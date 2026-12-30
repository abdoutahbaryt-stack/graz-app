// Codes promo (nur Personal mit Zahlungs-Zugang): Aktionen, Tüten-Codes erzeugen und drucken,
// einen Code direkt an der Rezeption ausgeben, Code suchen, unbenutzten Code sperren.
// Aktionen anlegen/ändern und viele Codes erzeugen dürfen nur Admin und Finanzen (der Server prüft das).
import { esc, icon, toast, once } from "../ui.js";

export function enter(ctx) {
  ctx.load("promoCamps", () => ctx.api.promoCampaigns());
  if (!ctx.S.data.pay) ctx.load("pay", () => ctx.api.payOverview());
}

const money = (n) => `${Math.round(Number(n) * 100) / 100} DH`;
const ST = { valid: "green", used: "navy", disabled: "red", expired: "red", ended: "red", unknown: "red" };
export const promoLink = (ctx, code) => (ctx.DEMO ? location.origin + location.pathname : ctx.CONFIG.PUBLIC_URL) + "#k/" + encodeURIComponent(code);

let qrLib = null;
export function loadQr() {
  return (qrLib ||= new Promise((res, rej) => { if (globalThis.qrcode) return res(globalThis.qrcode); const s = document.createElement("script"); s.src = "js/vendor/qrcode.js"; s.onload = () => res(globalThis.qrcode); s.onerror = rej; document.head.appendChild(s); }));
}
function qrSvg(url) { try { const q = globalThis.qrcode(0, "M"); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { return ""; } }

function statusPill(t, s) { return `<span class="pill ${ST[s] || ""} pr-st-${esc(s)}">${esc(t("pr_st_" + s))}</span>`; }

function campaignCard(ctx, c) {
  const { t, S } = ctx; const on = S.ui.prCamp === c.id;
  const courses = c.course_ids?.length ? c.course_ids.map((id) => (S.data.pay?.courses || []).find((x) => x.id === id)?.name || "?").join(", ") : t("pr_all_courses");
  return `<button class="card pr-camp ${on ? "on" : ""} ${c.active ? "" : "off"}" data-act="prCamp" data-id="${esc(c.id)}">
    <span class="row spread"><b dir="auto">${esc(c.name)}</b><span class="pr-disc" dir="ltr">−${esc(money(c.discount))}</span></span>
    <small class="muted">${esc([courses, c.first_month_only ? t("pr_first_month") : t("pr_any_month"), c.story_required ? t("pr_story_req") : t("pr_no_story"), c.expires_on ? t("pr_until", { d: c.expires_on.split("-").reverse().join(".") }) : t("pr_no_end"), c.active ? "" : t("pr_inactive")].filter(Boolean).join(" · "))}</small>
    <span class="pr-counts"><span>${esc(t("pr_n_codes", { n: c.codes }))}</span><span>${esc(t("pr_n_used", { n: c.used }))}</span>${c.disabled ? `<span>${esc(t("pr_n_disabled", { n: c.disabled }))}</span>` : ""}</span>
  </button>`;
}

function editForm(ctx, c) {
  const { t, S } = ctx; const courses = (S.data.pay?.courses || []).filter((x) => x.active !== false);
  const sel = new Set(c.course_ids || []);
  return `<form class="card stack pr-edit" data-form="prSave" data-id="${esc(c.id || "")}">
    <h3>${icon("edit", 18)} ${esc(c.id ? t("pr_edit") : t("pr_new_camp"))}</h3>
    <label for="pe-name">${esc(t("pr_name"))}<input id="pe-name" data-p required maxlength="80" value="${esc(c.name || "")}" dir="auto"></label>
    <label for="pe-sub">${esc(t("pr_subtitle"))}<input id="pe-sub" data-p maxlength="160" value="${esc(c.subtitle || "")}" dir="auto"></label>
    <div class="grid2">
      <label for="pe-disc">${esc(t("pr_discount"))} (DH)<input id="pe-disc" data-p type="number" min="1" max="5000" step="1" required value="${esc(c.discount ?? "")}" dir="ltr"></label>
      <label for="pe-exp">${esc(t("pr_expires"))}<input id="pe-exp" data-p type="date" value="${esc(c.expires_on || "")}"></label>
    </div>
    <fieldset class="pr-courses"><legend>${esc(t("pr_courses"))}</legend>
      <small class="muted">${esc(t("pr_courses_hint"))}</small>
      ${courses.map((x) => `<label class="inline"><input type="checkbox" class="pe-course" value="${esc(x.id)}" ${sel.has(x.id) ? "checked" : ""}> ${esc(x.name)} <small class="muted" dir="ltr">${esc(x.price ?? "")} DH</small></label>`).join("")}
    </fieldset>
    <label class="inline"><input id="pe-first" type="checkbox" ${c.first_month_only !== false ? "checked" : ""}> ${esc(t("pr_first_only"))}</label>
    <label class="inline"><input id="pe-story" type="checkbox" ${c.story_required ? "checked" : ""}> ${esc(t("pr_story_need"))}</label>
    <label class="inline"><input id="pe-public" type="checkbox" ${c.public_page ? "checked" : ""}> ${esc(t("pr_public"))}</label>
    <label class="inline"><input id="pe-active" type="checkbox" ${c.active !== false ? "checked" : ""}> ${esc(t("pr_active"))}</label>
    <div class="row"><button class="btn" type="submit">${icon("check", 16)} ${esc(t("save"))}</button><button class="btn ghost" type="button" data-act="prEdit" data-id="">${esc(t("cancel"))}</button></div>
  </form>`;
}

function findBox(ctx) {
  const { t, S } = ctx; const r = S.ui.prFound;
  return `<form class="card stack" data-form="prFind">
    <h3>${icon("key", 18)} ${esc(t("pr_find"))}</h3>
    <div class="row"><input id="pr-q" data-p class="grow" placeholder="GRZ-XXXX-XXXX" dir="ltr" autocomplete="off" autocapitalize="characters" value="${esc(S.ui.prQ || "")}"><button class="btn" type="submit">${esc(t("pr_check"))}</button></div>
    ${r ? r.status === "unknown" ? `<p class="desk-warn">${icon("bell", 15)} ${esc(t("pr_why_unknown"))}</p>` : `<div class="pr-found">
      <div class="row spread"><b dir="ltr" class="pr-codetxt">${esc(r.code)}</b>${statusPill(t, r.status)}</div>
      <small class="muted">${esc(r.campaign.name)} · −${esc(money(r.campaign.discount))}${r.bag_no ? " · " + esc(t("pr_bag", { n: r.bag_no })) : ""}${r.campaign.story_required ? " · " + esc(t("pr_story_req")) : ""}</small>
      ${r.used ? `<p class="small">${esc(t("pr_used_by", { n: r.used.student || "–", d: new Date(r.used.at).toLocaleDateString(), a: money(r.used.final), s: r.used.staff || "–" }))}</p>` : ""}
      ${r.status === "valid" ? `<button class="btn ghost sm" type="button" data-act="prDisable" data-id="${esc(r.id)}">${icon("close", 15)} ${esc(t("pr_disable"))}</button>` : ""}
    </div>` : ""}
  </form>`;
}

function codesList(ctx, c) {
  const { t, S } = ctx; const all = S.data.promoCodes?.[c.id];
  if (!all) return `<div class="skeleton row-sk"></div>`;
  const f = S.ui.prFilter || "all"; const list = f === "all" ? all : all.filter((x) => x.status === f);
  const seg = ["all", "valid", "used", "disabled"].map((k) => `<button class="${f === k ? "on" : ""}" data-act="prFilter" data-k="${k}">${esc(t(k === "all" ? "pr_all" : "pr_st_" + k))} <i class="count">${k === "all" ? all.length : all.filter((x) => x.status === k).length}</i></button>`).join("");
  return `<div class="seg">${seg}</div>
    <div class="pr-list">${list.length ? list.slice(0, S.ui.prMore ? 1000 : 60).map((x) => `<div class="pr-row">
      <span class="pr-bag" dir="ltr">${x.bag_no ? "#" + x.bag_no : "–"}</span>
      <span class="grow"><b dir="ltr" class="pr-codetxt">${esc(x.code)}</b>${x.student ? `<small class="muted"> · ${esc(x.student)}</small>` : x.note ? `<small class="muted"> · ${esc(x.note)}</small>` : ""}</span>
      ${statusPill(t, x.status)}
      ${x.status === "valid" ? `<button class="icon-btn" data-act="prDisable" data-id="${esc(x.id)}" title="${esc(t("pr_disable"))}" aria-label="${esc(t("pr_disable"))} ${esc(x.code)}">${icon("close", 16)}</button>` : `<span class="pr-x"></span>`}
    </div>`).join("") : `<div class="empty"><p>${esc(t("pr_none"))}</p></div>`}</div>
    ${list.length > 60 && !S.ui.prMore ? `<button class="btn ghost sm" data-act="prMore">${esc(t("pr_show_all", { n: list.length }))}</button>` : ""}`;
}

function detail(ctx, c) {
  const { t, S } = ctx; const iss = S.ui.prIssued;
  return `<section class="card stack pr-detail">
    <div class="row spread wrap"><h3 dir="auto">${esc(c.name)}</h3>${c.can_edit ? `<button class="btn ghost sm" data-act="prEdit" data-id="${esc(c.id)}">${icon("edit", 15)} ${esc(t("pr_edit"))}</button>` : ""}</div>
    <div class="pr-acts">
      <form class="row wrap" data-form="prIssue" data-id="${esc(c.id)}"><input id="pr-note" data-p class="grow" maxlength="200" placeholder="${esc(t("pr_note_ph"))}"><button class="btn green-btn" type="submit" ${c.active ? "" : "disabled"}>${icon("plus", 16)} ${esc(t("pr_issue"))}</button></form>
      ${iss && iss.campaign_id === c.id ? `<div class="pr-issued"><span>${esc(t("pr_issued"))}</span><b dir="ltr" class="pr-big">${esc(iss.code)}</b><div class="row wrap"><button class="btn sm" data-act="prCopy" data-k="${esc(iss.code)}">${esc(t("pr_copy"))}</button><button class="btn ghost sm" data-act="prPrintOne" data-k="${esc(iss.code)}">${icon("print", 15)} ${esc(t("pr_print"))}</button></div></div>` : ""}
      ${c.can_edit ? `<form class="row wrap" data-form="prGen" data-id="${esc(c.id)}"><label for="pr-n" class="row"><span>${esc(t("pr_gen_n"))}</span><input id="pr-n" data-p type="number" min="1" max="500" value="100" dir="ltr" class="pr-n"></label><button class="btn" type="submit" ${c.active ? "" : "disabled"}>${icon("qr", 16)} ${esc(t("pr_gen"))}</button></form>` : ""}
      <button class="btn ghost" data-act="prPrint" data-id="${esc(c.id)}">${icon("print", 16)} ${esc(t("pr_print_all"))}</button>
    </div>
    ${codesList(ctx, c)}
  </section>`;
}

function printSheet(ctx) {
  const { t, S } = ctx; const p = S.ui.prPrintList; if (!p) return "";
  return `<div class="pr-print" dir="ltr">
    <div class="pr-print-bar no-print"><button class="btn" data-act="prDoPrint">${icon("print", 16)} ${esc(t("pr_print"))}</button><button class="btn ghost" data-act="prPrintClose">${esc(t("close"))}</button><small>${esc(t("pr_print_hint", { n: p.items.length }))}</small></div>
    <div class="pr-sheet">${p.items.map((x) => `<div class="pr-label">
      <div class="pr-qr">${qrSvg(promoLink(ctx, x.code))}</div>
      <div class="pr-lt"><b>${esc(p.name)}</b><span class="pr-ar" dir="rtl">${esc(t("pr_label_ar", { a: Math.round(p.discount) }))}</span><span class="pr-lcode">${esc(x.code)}</span>${x.bag_no ? `<small>#${x.bag_no}</small>` : ""}</div>
    </div>`).join("")}</div>
  </div>`;
}

export function html(ctx) {
  const { t, S } = ctx;
  if (!ctx.hasPay()) return `<div class="page"><div class="empty">${icon("lock", 40)}<p>${esc(t("err_denied"))}</p></div></div>`;
  if (S.ui.prPrintList) return printSheet(ctx);
  const cs = S.data.promoCamps; const admin = cs?.[0]?.can_edit ?? (ctx.isAdmin() || !!S.me.can_finance);
  const cur = cs?.find((c) => c.id === S.ui.prCamp);
  const ed = S.ui.prEdit === "new" ? {} : S.ui.prEdit ? cs?.find((c) => c.id === S.ui.prEdit) : null;
  return `<div class="page pay promo">
    <div class="row spread wrap"><h1 class="page-title">${icon("gift", 26)} ${esc(t("pr_title"))}</h1><a class="btn ghost sm" href="#desk">${icon("home", 15)} ${esc(t("desk"))}</a></div>
    ${findBox(ctx)}
    ${ed ? editForm(ctx, ed) : admin ? `<button class="btn ghost" data-act="prEdit" data-id="new">${icon("plus", 16)} ${esc(t("pr_new_camp"))}</button>` : ""}
    ${!cs ? `<div class="skeleton row-sk"></div>` : cs.length ? `<div class="pr-camps">${cs.map((c) => campaignCard(ctx, c)).join("")}</div>` : `<div class="empty"><p>${esc(t("pr_no_camps"))}</p></div>`}
    ${cur ? detail(ctx, cur) : ""}
  </div>`;
}

async function loadCodes(ctx, id) { const r = await ctx.api.promoCodes(id); (ctx.S.data.promoCodes ||= {})[id] = r; ctx.render(); return r; }
async function refresh(ctx) { ctx.S.data.promoCamps = await ctx.api.promoCampaigns(); if (ctx.S.ui.prCamp) await loadCodes(ctx, ctx.S.ui.prCamp); ctx.render(); }

async function openPrint(ctx, name, discount, items) {
  try { await loadQr(); } catch (e) { toast(ctx.t("err_network"), "bad"); return; }
  ctx.S.ui.prPrintList = { name, discount, items }; window.scrollTo(0, 0); ctx.render();
}

export const actions = {
  async prCamp(ctx, el) { const id = el.dataset.id; ctx.S.ui.prCamp = ctx.S.ui.prCamp === id ? null : id; ctx.S.ui.prFilter = "all"; ctx.S.ui.prMore = false; ctx.render(); if (ctx.S.ui.prCamp) await loadCodes(ctx, id).catch((e) => toast(String(e.message || e), "bad")); },
  prEdit(ctx, el) { ctx.S.ui.prEdit = el.dataset.id || null; ctx.render(); },
  prFilter(ctx, el) { ctx.S.ui.prFilter = el.dataset.k; ctx.render(); },
  prMore(ctx) { ctx.S.ui.prMore = true; ctx.render(); },
  prSave: once(async (ctx, f) => {
    const v = (id) => f.querySelector("#" + id); const c = {
      id: f.dataset.id || null, name: v("pe-name").value.trim(), subtitle: v("pe-sub").value.trim(), discount: Number(v("pe-disc").value),
      expires_on: v("pe-exp").value || null, course_ids: [...f.querySelectorAll(".pe-course:checked")].map((x) => x.value),
      first_month_only: v("pe-first").checked, story_required: v("pe-story").checked, public_page: v("pe-public").checked, active: v("pe-active").checked };
    const r = await ctx.act(() => ctx.api.promoCampaignSave(c), ctx.t("saved"));
    ctx.S.ui.prEdit = null; ctx.S.ui.prCamp = r.id; await refresh(ctx);
  }),
  prGen: once(async (ctx, f) => {
    const n = Number(f.querySelector("#pr-n").value); if (!(n >= 1 && n <= 500)) return;
    const c = ctx.S.data.promoCamps.find((x) => x.id === f.dataset.id);
    const rows = await ctx.act(() => ctx.api.promoGenerate(c.id, n), ctx.t("pr_generated", { n }));
    await refresh(ctx); await openPrint(ctx, c.name, c.discount, rows);
  }),
  prIssue: once(async (ctx, f) => {
    const note = f.querySelector("#pr-note").value.trim();
    const r = await ctx.act(() => ctx.api.promoIssue(f.dataset.id, note));
    ctx.S.ui.prIssued = r; f.reset(); await refresh(ctx);
  }),
  async prCopy(ctx, el) { try { await navigator.clipboard.writeText(el.dataset.k); toast(ctx.t("pr_copied"), "ok"); } catch (e) { toast(el.dataset.k); } },
  prFind: once(async (ctx, f) => {
    const q = f.querySelector("#pr-q").value.trim(); ctx.S.ui.prQ = q; if (!q) { ctx.S.ui.prFound = null; ctx.render(); return; }
    ctx.S.ui.prFound = await ctx.act(() => ctx.api.promoCheck(q)); ctx.render();
  }),
  async prDisable(ctx, el) {
    if (!confirm(ctx.t("pr_disable_q"))) return;
    await ctx.act(() => ctx.api.promoDisable(el.dataset.id), ctx.t("pr_disabled_ok"));
    if (ctx.S.ui.prFound?.id === el.dataset.id) ctx.S.ui.prFound = await ctx.api.promoCheck(ctx.S.ui.prFound.code);
    await refresh(ctx);
  },
  async prPrint(ctx, el) {
    const c = ctx.S.data.promoCamps.find((x) => x.id === el.dataset.id); const all = ctx.S.data.promoCodes?.[c.id] || await loadCodes(ctx, c.id);
    const items = all.filter((x) => x.status === "valid"); if (!items.length) { toast(ctx.t("pr_none"), "bad"); return; }
    await openPrint(ctx, c.name, c.discount, items);
  },
  async prPrintOne(ctx, el) { const c = ctx.S.data.promoCamps.find((x) => x.id === ctx.S.ui.prCamp); await openPrint(ctx, c.name, c.discount, [{ code: el.dataset.k }]); },
  prDoPrint() { window.print(); },
  prPrintClose(ctx) { ctx.S.ui.prPrintList = null; ctx.render(); },
};
