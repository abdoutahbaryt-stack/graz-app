// Anrufe der Rezeption (#calls): jeden Tag 4 Personen. Erster Anruf 15 Tage nach der Anmeldung, danach jeden Monat.
// Kurz und ernst: zufrieden 1–5 (bei 1–3 „warum?“ Pflicht), App, bleibt nächsten Monat?, was verbessern (Pflicht).
import { esc, icon, toast } from "../ui.js";

const dmy = (d) => (d ? d.split("-").reverse().join("/") : "");
const wa = (p) => { let d = String(p || "").replace(/\D/g, ""); if (d.startsWith("0")) d = "212" + d.slice(1); return d; };

export function enter(ctx) { ctx.load("callsToday", () => ctx.api.callsToday()); }

function form(ctx, p) {
  const { t, S } = ctx; const a = S.ui.callAns || {};
  const ch = (k, v, l) => `<button type="button" class="cl-ch ${a[k] === v ? "on" : ""}" data-act="clPick" data-k="${k}" data-v="${v}">${l}</button>`;
  return `<form class="ap-c cl-form" data-form="clSave" data-id="${esc(p.id)}">
    <p class="cl-script">💬 ${esc(t(p.first ? "cl_script_first" : "cl_script", { n: String(p.name).split(/\s+/)[0], l: p.level || "" }))}</p>
    <b>1. ${esc(t("cl_q_happy"))}</b><div class="cl-row">${[1, 2, 3, 4, 5].map((v) => ch("happy", v, v)).join("")}</div>
    ${a.happy && a.happy <= 3 ? `<label for="cl-why" class="cl-need">${esc(t("cl_why"))}<textarea id="cl-why" data-p rows="2" required minlength="5"></textarea></label>` : ""}
    <b>2. ${esc(t("cl_q_app"))}</b><div class="cl-row">${ch("app", "uses", t("cl_app_uses"))}${ch("app", "has", t("cl_app_has"))}${ch("app", "no", t("cl_app_no"))}</div>
    <b>3. ${esc(t("cl_q_stay"))}</b><div class="cl-row">${ch("stay", "yes", t("cl_stay_yes"))}${ch("stay", "maybe", t("cl_stay_maybe"))}${ch("stay", "no", t("cl_stay_no"))}</div>
    <label for="cl-note"><b>4. ${esc(t("cl_q_better"))}</b><textarea id="cl-note" data-p rows="2" required minlength="10" placeholder="${esc(t("cl_q_better_ph"))}"></textarea></label>
    <div class="row wrap"><button class="btn green-btn" type="submit">✅ ${esc(t("save"))}</button><button class="btn ghost" type="button" data-act="clSkip" data-id="${esc(p.id)}">📵 ${esc(t("cl_no_answer"))}</button></div>
  </form>`;
}

export function html(ctx) {
  const { t, S } = ctx; const d = S.data.callsToday;
  if (!d) return `<div class="page ap"><div class="skeleton row-sk"></div></div>`;
  const total = d.done_today + d.list.length; const open = S.ui.callOpen;
  return `<div class="page ap">
    <div class="row spread wrap"><h1 class="ap-h">📞 ${esc(t("cl_title"))}</h1><span class="cl-count">${d.done_today} / ${Math.max(4, total)}</span></div>
    <div class="cl-prog">${Array.from({ length: Math.max(4, total) }, (_, i) => `<i class="${i < d.done_today ? "on" : ""}"></i>`).join("")}</div>
    <p class="ap-sub">${esc(t("cl_rule"))}</p>
    ${d.list.length ? d.list.map((p) => `<section class="ap-c cl-p">
        <div class="ap-t"><span class="ap-av" style="background:#007aff">${esc(String(p.name)[0])}</span>
          <span class="ap-n"><b>${esc(p.name)}${p.kid && p.parent ? ` · 👪 ${esc(p.parent)}` : ""}</b><small>${esc([p.course, p.teacher, p.level].filter(Boolean).join(" · "))} · ${esc(p.first ? t("cl_first") : t("cl_monthly"))}</small></span>
          <span class="cl-due ${p.due < new Date().toISOString().slice(0, 10) ? "late" : ""}">${esc(p.due < new Date().toISOString().slice(0, 10) ? t("cl_late", { d: dmy(p.due) }) : t("cl_today"))}</span></div>
        <div class="row wrap">${p.phone ? `<a class="btn sm" href="tel:${esc(p.phone.replace(/\s/g, ""))}">📞 ${esc(t("cl_call"))}</a><a class="btn sm" style="background:#25d366" href="https://wa.me/${wa(p.phone)}" target="_blank" rel="noopener">💬 WhatsApp</a>` : ""}
          <button class="btn ghost sm" data-act="clOpen" data-id="${esc(p.id)}">✍️ ${esc(t("cl_answers"))}</button>${p.app ? "" : `<span class="pill outline">📱 ${esc(t("cl_no_app"))}</span>`}</div>
        ${open === p.id ? form(ctx, p) : ""}
      </section>`).join("") : `<section class="ap-c cl-done">✅ ${esc(t("cl_all_done"))}</section>`}
    ${d.waiting ? `<p class="ap-sub">${esc(t("cl_tomorrow", { n: d.waiting }))}</p>` : ""}
  </div>`;
}

const reload = (ctx) => { ctx.S.ui.callOpen = null; ctx.S.ui.callAns = {}; ctx.load("callsToday", () => ctx.api.callsToday()); };
export const actions = {
  clOpen(ctx, el) { ctx.S.ui.callOpen = ctx.S.ui.callOpen === el.dataset.id ? null : el.dataset.id; ctx.S.ui.callAns = {}; ctx.render(); },
  clPick(ctx, el) { const v = el.dataset.k === "happy" ? Number(el.dataset.v) : el.dataset.v; ctx.S.ui.callAns = { ...(ctx.S.ui.callAns || {}), [el.dataset.k]: v }; ctx.render(); },
  async clSave(ctx, f) {
    const a = ctx.S.ui.callAns || {}; const note = f.querySelector("#cl-note").value.trim(); const why = f.querySelector("#cl-why")?.value.trim() || "";
    if (!a.happy || !a.app || !a.stay) { toast(ctx.t("cl_need_all"), "bad"); return; }
    if (a.happy <= 3 && why.length < 5) { toast(ctx.t("cl_why"), "bad"); return; }
    if (note.length < 10) { toast(ctx.t("cl_q_better"), "bad"); return; }
    await ctx.act(() => ctx.api.callSave(f.dataset.id, { ...a, why, note }), ctx.t("saved")); reload(ctx);
  },
  async clSkip(ctx, el) { await ctx.act(() => ctx.api.callSave(el.dataset.id, { skip: true }), ctx.t("cl_retry")); reload(ctx); },
};
