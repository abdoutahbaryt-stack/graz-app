// Monat auf einen Blick (nur Besitzer, #month): Monatsende-Vorschau, neue Anmeldungen, Abmeldungen mit Grund,
// App-Nutzung, Anwesenheit eingetragen, Anrufe – und die Lehrkraft des Monats (geheim bis zur Bekanntgabe, +500 DH).
import { esc, icon, toast, loc, todayISO } from "../ui.js";
import { feeOf, money, unpaidCard } from "./pay.js";
import { FLAT, PCT, isFlatCourse, partOf } from "../pay-simple.js";

const W = [["att", 25, "✅"], ["notes", 20, "📝"], ["app", 20, "📱"], ["busy", 15, "🔥"], ["stay", 10, "💪"], ["calls", 10, "📞"]];
const COL = ["#ff9500", "#007aff", "#af52de", "#34c759", "#ff2d55", "#5ac8fa"];
const monthName = (m) => new Date(m + "-15T12:00:00").toLocaleDateString(loc(), { month: "long", year: "numeric" });

export function enter(ctx) {
  ctx.load("monthStats", () => ctx.api.monthStats());
  ctx.load("pay", () => ctx.api.payOverview());
  ctx.load("payReport", () => ctx.api.payReport());
  if (ctx.S.data.cashNowM === undefined) ctx.load("cashNowM", () => ctx.api.cashDay(todayISO()).then((x) => x?.status?.balance ?? null).catch(() => null));
}

// Monatsende: schon da, noch offen, Lehrkräfte grob nach Abmachung, feste Kosten
function money2(ctx) {
  const { S } = ctx; const d = S.data.pay, r = S.data.payReport; if (!d || !r) return null;
  const m = todayISO().slice(0, 7), end = m + "-31";
  const pays = r.payments.filter((p) => p.paid_on.slice(0, 7) === m); const extras = (r.extras || []).filter((x) => x.paid_on.slice(0, 7) === m);
  const inNow = pays.reduce((a, p) => a + Number(p.amount), 0) + extras.reduce((a, x) => a + Number(x.amount), 0);
  const open = d.students.filter((s) => s.active !== false && s.next_payday && s.next_payday <= end);
  const owe = open.reduce((a, s) => a + Math.max(0, feeOf(s, d) - (Number(s.part_paid) || 0)), 0);
  const costs = r.costs.filter((c) => c.month.slice(0, 7) === m).reduce((a, c) => a + Number(c.amount), 0);
  const sh = (tn) => r.shares.find((x) => x.teacher_name === tn) || {};
  const tOf = (amount, s) => { const c = d.courses.find((y) => y.id === s.course_id); const tn = c?.teacher_name; const x = sh(tn); if (!tn || x.fixed_amount != null) return 0; return (isFlatCourse(c) ? FLAT : amount * PCT / 100) * partOf(s.signing_date, m); };   // einfache Regel: 200 DH (Deutsch/Spanisch) oder 40 %
  const tNow = pays.reduce((a, p) => { return a + tOf(Number(p.amount), { course_id: p.course_id, signing_date: p.signing_date }); }, 0)
    + r.shares.filter((x) => x.fixed_amount != null).reduce((a, x) => a + Number(x.fixed_amount), 0);
  const tAll = tNow + open.reduce((a, s) => a + tOf(Math.max(0, feeOf(s, d) - (Number(s.part_paid) || 0)), s), 0);
  return { inNow, owe, open: open.length, all: inNow + owe, pNow: Math.round(inNow - tNow - costs), pAll: Math.round(inNow + owe - tAll - costs), costs, tAll: Math.round(tAll) };
}


// Ein abgeschlossener Monat auf einen Blick: was kam rein (Zahlungen + Sonstiges), pro Lehrkraft, pro Woche, neu / aufgehört
const shiftMonth = (m, n) => { const d = new Date(m + "-15T12:00:00"); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 7); };
function pastMonth(ctx) {
  const { S, t } = ctx; const d = S.data.pay, r = S.data.payReport; if (!d || !r) return "";
  const cur = todayISO().slice(0, 7); const m = S.ui.apPast || shiftMonth(cur, -1);
  const pays = r.payments.filter((p) => p.paid_on.slice(0, 7) === m); const extras = (r.extras || []).filter((x) => x.paid_on.slice(0, 7) === m);
  const sum = (a) => a.reduce((x, y) => x + Number(y.amount), 0);
  const kinds = {}; extras.forEach((x) => { const k = x.kind || "other"; (kinds[k] = kinds[k] || { n: 0, a: 0 }); kinds[k].n++; kinds[k].a += Number(x.amount); });
  const teach = {}; pays.forEach((p) => { const c = d.courses.find((y) => y.id === p.course_id); const k = c?.teacher_name || c?.name || "–"; (teach[k] = teach[k] || { n: 0, a: 0 }); teach[k].n++; teach[k].a += Number(p.amount); });
  const weeks = [0, 0, 0, 0, 0]; pays.forEach((p) => { weeks[Math.min(4, Math.floor((Number(p.paid_on.slice(8, 10)) - 1) / 7))] += Number(p.amount); });
  const wl = ["1–7", "8–14", "15–21", "22–28", "29–31"]; const wmax = Math.max(1, ...weeks);
  const nNew = d.students.filter((s) => (s.signing_date || "").slice(0, 7) === m).length;
  const nStop = d.students.filter((s) => s.active === false && (s.stopped_at || "").slice(0, 7) === m).length;
  const kl = (k) => { const x = t("ex_" + k); return x === "ex_" + k ? k : x; };
  const total = sum(pays) + sum(extras);
  return `<section class="ap-c" id="ap-past">
    <div class="ap-row"><button class="ap-nav" data-act="apPastPrev" aria-label="‹">‹</button><b>📅 ${esc(monthName(m))}</b><button class="ap-nav" data-act="apPastNext" aria-label="›" ${m >= shiftMonth(cur, -1) ? "disabled" : ""}>›</button></div>
    <div class="ap-big" dir="ltr">${money(total)} <small>DH</small></div>
    <div class="ap-row"><span>${esc(t("ap_p_pays", { n: pays.length, s: new Set(pays.map((p) => p.student_id)).size }))}</span><b dir="ltr">${money(sum(pays))}</b></div>
    ${Object.entries(kinds).map(([k, v]) => `<div class="ap-row"><span>${esc(kl(k))} (${v.n})</span><b dir="ltr">${money(v.a)}</b></div>`).join("")}
    ${Object.keys(teach).length ? `<span class="ap-k">${esc(t("ap_p_teach"))}</span>${Object.entries(teach).sort((a, b) => b[1].a - a[1].a).map(([k, v]) => `<div class="ap-row"><span>${esc(k)} <small class="ap-sub">· ${v.n}</small></span><b dir="ltr">${money(v.a)}</b></div>`).join("")}` : ""}
    ${pays.length ? `<span class="ap-k">${esc(t("ap_p_weeks"))}</span>${weeks.map((w, i) => `<div class="ap-row"><span dir="ltr" style="min-width:52px">${wl[i]}</span><span class="ap-bar" style="flex:1"><i style="width:${Math.round(w / wmax * 100)}%;background:#34c759"></i></span><b dir="ltr" style="min-width:64px;text-align:end">${money(w)}</b></div>`).join("")}` : `<span class="ap-sub">${esc(t("ap_p_none"))}</span>`}
    <div class="ap-row ap-sub"><span>+${nNew} ${esc(t("ap_new"))}</span><span>−${nStop} ${esc(t("ap_stopped"))}</span></div>
  </section>`;
}

const ring = (v, col, size = 110) => `<span class="ap-ring" style="--v:${Math.max(0, Math.min(100, v))};--c:${col};--s:${size}px"><span><b>${v}</b><small>/100</small></span></span>`;

export function html(ctx) {
  const { t, S } = ctx; const st = S.data.monthStats; const mo = money2(ctx); const cash = S.data.cashNowM;
  if (!st) return `<div class="page ap"><div class="skeleton row-sk"></div><div class="skeleton row-sk"></div></div>`;
  const reasons = Object.entries(st.reasons || {}).sort((a, b) => b[1] - a[1]);
  const top = st.rank[0]; const win = st.winner;
  const open = S.ui.apReveal;
  return `<div class="page ap">
    <span class="ap-k">${esc(monthName(st.month))} · 🔒 ${esc(t("ap_only_you"))}</span>
    <h1 class="ap-h">📊 ${esc(t("ap_title"))}</h1>

    ${mo ? `<section class="ap-c">
      <span class="ap-k">🔮 ${esc(t("ap_if_all"))}</span>
      <div class="ap-big" dir="ltr">${money(mo.all)} <small>DH</small></div>
      <div class="ap-bar"><i style="width:${mo.all ? Math.round(mo.inNow / mo.all * 100) : 0}%;background:#34c759"></i><i style="width:${mo.all ? Math.round(mo.owe / mo.all * 100) : 0}%;background:#c7f0d3"></i></div>
      <div class="ap-row ap-sub"><span>● ${esc(t("ap_in", { a: money(mo.inNow) }))}</span><span>○ ${esc(t("ap_owe", { a: money(mo.owe), n: mo.open }))}</span></div>
      <div class="ap-row"><span>${esc(t("ap_profit_all"))}</span><b dir="ltr" class="${mo.pAll >= 0 ? "g" : "r"}">${mo.pAll >= 0 ? "+" : ""}${money(mo.pAll)}</b></div>
      <div class="ap-row"><span>${esc(t("ap_profit_now"))}</span><b dir="ltr" class="${mo.pNow >= 0 ? "o" : "r"}">${mo.pNow >= 0 ? "+" : ""}${money(mo.pNow)}</b></div>
      <div class="ap-row ap-sub"><span>${esc(t("ap_minus", { a: money(mo.tAll), c: money(mo.costs) }))}</span></div>
      ${cash != null ? `<div class="ap-row"><span>💵 ${esc(t("fc_cash"))}</span><b dir="ltr">${money(cash)}</b></div>` : ""}
    </section>` : `<div class="skeleton row-sk"></div>`}

    <div class="ap-g3">
      <div class="ap-mini"><b class="g">+${st.new}</b><span>${esc(t("ap_new"))}</span></div>
      <div class="ap-mini"><b class="r">−${st.stopped}</b><span>${esc(t("ap_stopped"))}</span></div>
      <div class="ap-mini"><b class="b">${st.active}</b><span>${esc(t("ap_active"))}</span></div>
    </div>
    ${reasons.length ? `<section class="ap-c"><span class="ap-k">${esc(t("ap_why_stop"))}</span>${reasons.map(([k, n]) => `<div class="ap-row"><span>${esc(t("stop_r_" + k))}</span><b>${n}</b></div>`).join("")}</section>` : ""}
    <section class="ap-c"><div class="ap-row"><span>📞 ${esc(t("ap_calls"))}</span><b>${st.calls}</b></div>
      ${st.risk.length ? `<span class="ap-k r">⚠️ ${esc(t("ap_risk"))}</span>${st.risk.map((x) => `<div class="ap-row"><span>${esc(x.name || "?")}</span><small class="ap-sub">${esc(x.why || "")}</small></div>`).join("")}` : ""}
      <a class="ap-link" href="#calls">${esc(t("ap_to_calls"))} ›</a></section>

    ${pastMonth(ctx)}

    ${unpaidCard(ctx)}
  </div>`;
}

function reasonsOf(ctx, r) {
  const { t } = ctx; const f = r.facts; const out = [];
  out.push(t("ap_r_att", { n: Math.round(r.part.att * 100) }));
  if (f.notes) out.push(t("ap_r_notes", { n: f.notes }));
  out.push(t("ap_r_app", { n: Math.round(r.part.app * 100) }));
  if (!f.stopped) out.push(t("ap_r_stay"));
  if (f.happy != null) out.push(t("ap_r_happy", { n: f.happy }));
  return out;
}

export const actions = {
  apPastPrev(ctx) { const c = todayISO().slice(0, 7); ctx.S.ui.apPast = shiftMonth(ctx.S.ui.apPast || shiftMonth(c, -1), -1); ctx.render(); },
  apPastNext(ctx) { const c = todayISO().slice(0, 7); const n = shiftMonth(ctx.S.ui.apPast || shiftMonth(c, -1), 1); if (n < c) { ctx.S.ui.apPast = n; ctx.render(); } },
  apReveal(ctx) { ctx.S.ui.apReveal = !ctx.S.ui.apReveal; ctx.render(); },
  async apAnnounce(ctx) {
    const top = ctx.S.data.monthStats?.rank?.[0]; if (!top) return;
    await ctx.act(() => ctx.api.announceWinner(top.teacher, top.score, reasonsOf(ctx, top)), ctx.t("saved"));
    ctx.S.ui.apReveal = false; ctx.load("monthStats", () => ctx.api.monthStats()); ctx.load("payReport", () => ctx.api.payReport());
  },
};
