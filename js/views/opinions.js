// Meinung der Lehrkräfte: einmal pro Monat 4 offene Fragen (gefällt / gefällt nicht / ändern / Idee).
// Lehrkraft füllt im Lehrer-Bereich aus, nur der Besitzer liest (Büro → Meinung der Lehrkräfte).
import { esc, icon, toast, loc } from "../ui.js";

const MIN = 15;
const Q = [["op-liked", "op_q_liked", "👍"], ["op-disliked", "op_q_disliked", "👎"], ["op-change", "op_q_change", "🔧"], ["op-idea", "op_q_idea", "💡"]];
const monthName = (m) => (m ? new Date(m.slice(0, 7) + "-15T12:00:00").toLocaleDateString(loc(), { month: "long", year: "numeric" }) : "");

// ---------- Lehrkraft ----------
export function loadTeacher(ctx) { if (ctx.S.me.role === "teacher" && ctx.api.opinionMine) ctx.load("opMine", () => ctx.api.opinionMine().catch(() => null)); }
export function teacherCard(ctx) {
  const { t, S } = ctx; const m = S.data.opMine; if (!m) return "";
  if (m.done && !S.ui.opEdit) return `<section class="card row wrap spread op-done"><span>✅ ${esc(t("op_done", { m: monthName(m.month) }))}</span><button class="link-btn small" data-act="opEdit">${esc(t("op_edit"))}</button></section>`;
  if (!S.ui.opOpen && !S.ui.opEdit) return `<section class="card stack op-card"><b>📝 ${esc(t("op_title", { m: monthName(m.month) }))}</b><small class="muted">${esc(t("op_sub"))}</small><div class="row"><button class="btn" data-act="opOpen">${esc(t("op_start"))}</button></div></section>`;
  return `<form class="card stack op-card" data-form="opSend">
    <b>📝 ${esc(t("op_title", { m: monthName(m.month) }))}</b>
    <small class="muted">🔒 ${esc(t("op_private"))}</small>
    ${Q.map(([id, k, e]) => `<label class="stack" for="${id}"><b>${e} ${esc(t(k))}</b><textarea id="${id}" data-p rows="3" minlength="${MIN}" maxlength="2000" required placeholder="${esc(t("op_ph"))}"></textarea></label>`).join("")}
    <div class="row"><button class="btn green-btn" type="submit">${icon("send", 16)} ${esc(t("op_send"))}</button><button class="btn ghost" type="button" data-act="opClose">${esc(t("cancel"))}</button></div>
  </form>`;
}

// ---------- Besitzer ----------
export function loadResults(ctx) { ctx.load("opResults", () => ctx.api.opinionResults()); }
export function ownerTab(ctx) {
  const { t, S } = ctx; if (!S.me.is_owner) return ""; const r = S.data.opResults;
  if (!r) return `<div class="skeleton row-sk"></div>`;
  const miss = r.missing || [];
  const byMonth = {}; (r.answers || []).forEach((a) => (byMonth[a.month] ||= []).push(a));
  return `<p class="muted small">🔒 ${esc(t("op_owner_hint"))}</p>
    ${miss.length ? `<div class="card op-miss">🔴 <b>${esc(t("op_missing", { m: monthName(r.month) }))}</b> ${miss.map(esc).join(" · ")}</div>` : `<div class="card op-ok">✅ ${esc(t("op_all_done"))}</div>`}
    ${Object.keys(byMonth).length ? Object.entries(byMonth).map(([m, list]) => `<h3 class="op-m">${esc(monthName(m))}</h3>` + list.map((a) => `<div class="card stack op-res">
        <b>${esc(a.teacher)}</b>
        ${Q.map(([, k, e], i) => `<div class="op-a"><small>${e} ${esc(t(k))}</small><p dir="auto">${esc(a[["liked", "disliked", "change", "idea"][i]])}</p></div>`).join("")}
      </div>`).join("")).join("") : `<div class="empty"><p>${esc(t("op_none"))}</p></div>`}`;
}

export const opinionActions = {
  opOpen(ctx) { ctx.S.ui.opOpen = true; ctx.render(); },
  opEdit(ctx) { ctx.S.ui.opEdit = true; ctx.render(); },
  opClose(ctx) { ctx.S.ui.opOpen = false; ctx.S.ui.opEdit = false; ctx.render(); },
  async opSend(ctx, f) {
    const v = Object.fromEntries(Q.map(([id]) => [id, f.querySelector("#" + id).value.trim()]));
    if (Object.values(v).some((x) => x.length < MIN)) { toast(ctx.t("op_short", { n: MIN }), "bad"); return; }
    await ctx.act(() => ctx.api.opinionSend(v["op-liked"], v["op-disliked"], v["op-change"], v["op-idea"]), ctx.t("op_thanks"));
    ctx.S.ui.opOpen = false; ctx.S.ui.opEdit = false; ctx.load("opMine", () => ctx.api.opinionMine());
  },
};
