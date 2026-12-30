// Fortschritt pro Schüler:in: jede Woche eine kurze Notiz (3 Farben + ein Satz),
// jeden Monat ein ganzer Bericht (Niveau, Fähigkeiten, Stärken, was üben), zum Drucken oder per WhatsApp.
// Die Lehrkraft schreibt im Kurs (Reiter "Fortschritt"), die Familie sieht es unter Schule → Anwesenheit & Noten.
import { esc, icon, todayISO, toast, once } from "../ui.js";
import { LEVELS, levelBadge } from "./placement-field.js";

// 1 = rot (muss üben), 2 = gelb (geht), 3 = grün (gut)
const COL = { 1: "red", 2: "gold", 3: "green" };
export const WEEK_MARKS = ["part", "under", "hw"];             // Mitmachen, Verstehen, Hausaufgaben
export const MONTH_MARKS = ["l", "r", "w", "s", "g", "v"];     // Hören, Lesen, Schreiben, Sprechen, Grammatik, Wortschatz
export const GOOD = ["listen", "speak", "read", "write", "vocab", "hw", "focus"];
export const TODO = ["hw", "read", "write", "vocab", "speak", "listen", "focus", "come"];

// Montag der aktuellen Woche (die Wochen-Notiz gilt für eine Woche)
export function weekStart(d = new Date()) { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return todayISO(x); }
const monthOf = (iso) => String(iso || "").slice(0, 7);

const dot = (v) => `<i class="pn-dot ${COL[v] || "empty"}"></i>`;
const markRow = (ctx, k, v, prefix) => `<div class="row spread pn-mark"><span>${esc(ctx.t(prefix + k))}</span>${dot(v)}</div>`;

// ---------- Lehrkraft: Reiter "Fortschritt" im Kurs ----------
export function loadNotes(ctx, cid) { ctx.load("pn_" + cid, () => ctx.api.progressNotes(cid)); }

export function notesTab(ctx, c) {
  const { t, S } = ctx; const roster = S.data["roster_" + c.id]; const notes = S.data["pn_" + c.id];
  if (!roster || !notes) return `<div class="skeleton row-sk"></div><div class="skeleton row-sk"></div>`;
  if (!roster.length) return `<div class="empty"><p>${esc(t("no_students_course"))}</p></div>`;
  const wk = weekStart(); const mo = monthOf(todayISO());
  const hasW = (sid) => notes.some((n) => n.student_id === sid && n.kind === "week" && n.day === wk);
  const hasM = (sid) => notes.some((n) => n.student_id === sid && n.kind === "month" && monthOf(n.day) === mo);
  const doneW = roster.filter((s) => hasW(s.id)).length; const doneM = roster.filter((s) => hasM(s.id)).length;
  const open = S.ui.pnOpen; // { id, kind }
  return `
    <div class="tiles">
      <div class="tile ${doneW === roster.length ? "green" : "gold"}">${icon("check", 20)}<b>${doneW} / ${roster.length}</b><small>${esc(t("pn_week_done"))}</small></div>
      <div class="tile ${doneM === roster.length ? "green" : ""}">${icon("letter", 20)}<b>${doneM} / ${roster.length}</b><small>${esc(t("pn_month_done"))}</small></div>
    </div>
    <small class="muted">${esc(t("pn_hint"))}</small>
    <div class="list">${roster.map((s) => {
      const lastM = notes.find((n) => n.student_id === s.id && n.kind === "month");
      const isOpen = open && open.id === s.id;
      return `<div class="item pn-row ${isOpen ? "on" : ""}">
        <div class="row spread wrap">
          <span class="grow"><b>${esc(s.name)}</b> ${levelBadge(s)}<br><small class="${hasW(s.id) ? "ok" : "muted"}">${hasW(s.id) ? "✓ " + esc(t("pn_week_ok")) : "○ " + esc(t("pn_week_open"))}</small></span>
          <span class="row">
            <button class="btn sm ${isOpen && open.kind === "week" ? "" : "ghost"}" data-act="pnOpen" data-id="${esc(s.id)}" data-k="week">${icon("check", 15)} ${esc(t("pn_week"))}</button>
            <button class="btn sm ${isOpen && open.kind === "month" ? "" : "ghost"}" data-act="pnOpen" data-id="${esc(s.id)}" data-k="month">${icon("letter", 15)} ${esc(t("pn_month"))}</button>
            ${lastM ? `<button class="icon-btn" data-act="pnPrint" data-id="${esc(lastM.id)}" data-cid="${esc(c.id)}" aria-label="${esc(t("pn_print"))}" title="${esc(t("pn_print"))}">${icon("download", 18)}</button><a class="icon-btn" href="https://wa.me/?text=${encodeURIComponent(waText(ctx, lastM))}" target="_blank" rel="noopener" aria-label="WhatsApp" title="WhatsApp">${icon("chat", 18)}</a>` : ""}
          </span>
        </div>
        ${isOpen ? (open.kind === "week" ? weekForm(ctx, c, s, notes) : monthForm(ctx, c, s, notes)) : ""}
      </div>`;
    }).join("")}</div>`;
}

const pick3 = (ctx, name, cur, label) => `<div class="pn-pick"><span>${esc(label)}</span><span class="pn-cols" role="radiogroup" aria-label="${esc(label)}">${[3, 2, 1].map((v) => `<label class="pn-c ${COL[v]}"><input type="radio" name="${name}" value="${v}" ${Number(cur) === v ? "checked" : ""}><span>${esc(ctx.t("pn_c" + v))}</span></label>`).join("")}</span></div>`;
const chips = (ctx, name, keys, prefix, sel = []) => `<div class="chips">${keys.map((k) => `<label class="chip pn-chip"><input type="checkbox" name="${name}" value="${k}" ${sel.includes(k) ? "checked" : ""}> ${esc(ctx.t(prefix + k))}</label>`).join("")}</div>`;

function weekForm(ctx, c, s, notes) {
  const { t } = ctx; const prev = notes.find((n) => n.student_id === s.id && n.kind === "week" && n.day === weekStart());
  return `<form class="stack pn-form" data-form="pnSave" data-id="${esc(s.id)}" data-cid="${esc(c.id)}" data-k="week">
    <b>${esc(t("pn_week_title"))}</b>
    ${WEEK_MARKS.map((k) => pick3(ctx, "m_" + k, prev?.marks?.[k], t("pn_m_" + k))).join("")}
    <span class="muted small">${esc(t("pn_todo_q"))}</span>
    ${chips(ctx, "todo", TODO, "pn_todo_", prev?.todo || [])}
    <label>${esc(t("pn_note"))}<input name="note" maxlength="200" value="${esc(prev?.note || "")}" placeholder="${esc(t("pn_note_ph"))}"></label>
    <div class="row"><button class="btn green-btn sm" type="submit">${icon("check", 15)} ${esc(t("save"))}</button><button class="btn ghost sm" type="button" data-act="pnOpen" data-id="">${esc(t("cancel"))}</button></div>
  </form>`;
}

function monthForm(ctx, c, s, notes) {
  const { t } = ctx; const prev = notes.find((n) => n.student_id === s.id && n.kind === "month" && monthOf(n.day) === monthOf(todayISO()));
  const lv = prev?.level || s.level || "";
  return `<form class="stack pn-form" data-form="pnSave" data-id="${esc(s.id)}" data-cid="${esc(c.id)}" data-k="month">
    <b>${esc(t("pn_month_title"))}</b>
    <label>${esc(t("lvl_level"))}<select name="level"><option value="">–</option>${LEVELS.map((x) => `<option ${x === lv ? "selected" : ""}>${x}</option>`).join("")}</select></label>
    ${MONTH_MARKS.map((k) => pick3(ctx, "m_" + k, prev?.marks?.[k], t("pn_s_" + k))).join("")}
    <span class="muted small">${esc(t("pn_good_q"))}</span>
    ${chips(ctx, "good", GOOD, "pn_good_", prev?.good || [])}
    <span class="muted small">${esc(t("pn_todo_q"))}</span>
    ${chips(ctx, "todo", TODO, "pn_todo_", prev?.todo || [])}
    <label>${esc(t("pn_note"))}<textarea name="note" rows="2" maxlength="300" placeholder="${esc(t("pn_note_ph"))}">${esc(prev?.note || "")}</textarea></label>
    <div class="row"><button class="btn green-btn sm" type="submit">${icon("check", 15)} ${esc(t("save"))}</button><button class="btn ghost sm" type="button" data-act="pnOpen" data-id="">${esc(t("cancel"))}</button></div>
  </form>`;
}

// ---------- Familie: Karte unter "Anwesenheit & Noten" ----------
export function familyNotes(ctx, notes) {
  const { t } = ctx; if (!notes?.length) return "";
  const byStudent = {}; notes.forEach((n) => { (byStudent[n.student_id] ||= []).push(n); });
  return Object.values(byStudent).map((list) => {
    const w = list.find((n) => n.kind === "week"); const m = list.find((n) => n.kind === "month"); const any = w || m;
    return `<section class="card stack pn-family">
      <div class="row spread wrap"><h3>${icon("star", 18)} ${esc(any.student_name || "")}</h3>${m?.level ? `<span class="lvl-badge">${esc(m.level)}</span>` : ""}</div>
      ${w ? `<div class="stack"><b class="small">${esc(t("pn_this_week"))} · <span class="muted">${esc(fmtDay(w.day))}</span></b>
        ${WEEK_MARKS.map((k) => markRow(ctx, k, w.marks?.[k], "pn_m_")).join("")}
        ${todoText(ctx, w)}${w.note ? `<p class="pn-note">“${esc(w.note)}” <small class="muted">– ${esc(w.teacher_name || "")}</small></p>` : ""}</div>` : ""}
      ${m ? `<details ${w ? "" : "open"}><summary><b>${esc(t("pn_month_report"))} · ${esc(fmtMonth(m.day))}</b></summary>
        <div class="stack">${MONTH_MARKS.map((k) => markRow(ctx, k, m.marks?.[k], "pn_s_")).join("")}
        ${m.good?.length ? `<p><b>${esc(t("pn_good_h"))}:</b> ${m.good.map((k) => esc(t("pn_good_" + k))).join(" · ")}</p>` : ""}
        ${todoText(ctx, m)}${m.note ? `<p class="pn-note">“${esc(m.note)}”</p>` : ""}
        <button class="btn ghost sm" data-act="pnPrint" data-id="${esc(m.id)}" data-cid="family">${icon("download", 15)} ${esc(t("pn_print"))}</button></div></details>` : ""}
    </section>`;
  }).join("");
}
const todoText = (ctx, n) => n.todo?.length ? `<p><b>${esc(ctx.t("pn_todo_h"))}:</b> ${n.todo.map((k) => esc(ctx.t("pn_todo_" + k))).join(" · ")}</p>` : "";
const fmtDay = (iso) => iso ? iso.split("-").reverse().join(".") : "";
const fmtMonth = (iso) => iso ? iso.slice(5, 7) + "/" + iso.slice(0, 4) : "";

// ---------- Monatsbericht zum Drucken / als PDF speichern (Arabisch + Französisch, wie die Quittung) ----------
const AR = { 1: "يحتاج تدريبا", 2: "مقبول", 3: "جيد" }; const FR = { 1: "À travailler", 2: "Correct", 3: "Bien" };
export function printReport(ctx, n) {
  const T = (k) => ctx.tIn ? ctx.tIn("ar", k) : ctx.t(k); const F = (k) => ctx.tIn ? ctx.tIn("fr", k) : "";
  const base = location.href.split("#")[0];
  const row = (k) => { const v = n.marks?.[k]; const c = { 1: "#c0392b", 2: "#b8892b", 3: "#1f8a4c" }[v] || "#999"; return `<tr><td>${esc(T("pn_s_" + k))} <span class="fr">${esc(F("pn_s_" + k))}</span></td><td><b style="color:${c}">● ${AR[v] || "–"}</b> <span class="fr">${FR[v] || ""}</span></td></tr>`; };
  const list = (arr, p) => (arr || []).map((k) => `<li>${esc(T(p + k))} <span class="fr">${esc(F(p + k))}</span></li>`).join("");
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(n.student_name || "")} – ${fmtMonth(n.day)}</title><link rel="stylesheet" href="${new URL("css/fonts.css", base).href}">
  <style>body{font-family:Tajawal,Arial,sans-serif;max-width:620px;margin:24px auto;padding:0 16px;color:#0e1626}h1{font-size:22px;margin:0}h2{font-size:16px;margin:18px 0 6px}table{width:100%;border-collapse:collapse}td{padding:7px 8px;border-bottom:1px solid #e3e3e3}.fr{direction:ltr;color:#667;font-size:12.5px}.top{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0e2a5c;padding-bottom:10px}.lv{display:inline-block;background:#0e2a5c;color:#fff;border-radius:99px;padding:2px 12px;font-weight:700}.note{background:#f6f3ea;border-radius:10px;padding:10px 12px}ul{margin:4px 0;padding-inline-start:20px}.sig{margin-top:36px;display:flex;justify-content:space-between;color:#666}@media print{button{display:none}}</style></head><body>
  <div class="top"><div><h1>تقرير التقدم الشهري</h1><div class="fr">Bulletin de progrès mensuel · ${fmtMonth(n.day)}</div></div><img src="${new URL("assets/logo-wide.jpg", base).href}" alt="" style="height:56px"></div>
  <p><b>${esc(n.student_name || "")}</b> · ${esc(n.course_name || "")} · ${esc(n.teacher_name || "")}${n.level ? ` · المستوى <span class="lv">${esc(n.level)}</span>` : ""}</p>
  <h2>المهارات <span class="fr">Compétences</span></h2><table>${MONTH_MARKS.map(row).join("")}</table>
  ${n.good?.length ? `<h2>نقاط القوة <span class="fr">Points forts</span></h2><ul>${list(n.good, "pn_good_")}</ul>` : ""}
  ${n.todo?.length ? `<h2>ما يجب التدرب عليه <span class="fr">À travailler</span></h2><ul>${list(n.todo, "pn_todo_")}</ul>` : ""}
  ${n.note ? `<h2>ملاحظة الأستاذ <span class="fr">Remarque</span></h2><p class="note">${esc(n.note)}</p>` : ""}
  <p class="fr">Graz Language Center · Dakhla · ${esc((ctx.CONFIG?.CONTACT_PHONES || []).join(" · "))}</p>
  <div class="sig"><span>توقيع الأستاذ</span><span>توقيع ولي الأمر</span></div>
  <p><button onclick="print()">طباعة / PDF</button></p></body></html>`;
  const w = window.open("", "_blank");
  if (w) { w.document.write(html); w.document.close(); } else toast(ctx.t("rc_popup"));
}

// Kurzer WhatsApp-Text zum Monatsbericht
export function waText(ctx, n) {
  const T = (k) => ctx.tIn ? ctx.tIn("ar", k) : ctx.t(k);
  return [`مركز غراتس للغات – تقرير ${fmtMonth(n.day)}`, `${n.student_name || ""}${n.level ? " · المستوى " + n.level : ""}`,
    ...MONTH_MARKS.map((k) => `${T("pn_s_" + k)}: ${AR[n.marks?.[k]] || "–"}`),
    n.todo?.length ? "يتدرب على: " + n.todo.map((k) => T("pn_todo_" + k)).join("، ") : "", n.note ? "ملاحظة: " + n.note : ""].filter(Boolean).join("\n");
}

export const notesActions = {
  pnOpen(ctx, el) { const id = el.dataset.id; ctx.S.ui.pnOpen = id && !(ctx.S.ui.pnOpen?.id === id && ctx.S.ui.pnOpen?.kind === el.dataset.k) ? { id, kind: el.dataset.k } : null; ctx.render(); },
  pnSave: once(async (ctx, f) => {
    const { S, t } = ctx; const kind = f.dataset.k; const cid = f.dataset.cid; const fd = new FormData(f);
    const keys = kind === "week" ? WEEK_MARKS : MONTH_MARKS; const marks = {};
    keys.forEach((k) => { const v = Number(fd.get("m_" + k)); if (v >= 1 && v <= 3) marks[k] = v; });
    if (Object.keys(marks).length < keys.length) { toast(t("pn_need_colors")); return; }
    const row = { student_id: f.dataset.id, course_id: cid, kind, day: kind === "week" ? weekStart() : todayISO().slice(0, 8) + "01",
      marks, good: fd.getAll("good"), todo: fd.getAll("todo"), note: String(fd.get("note") || "").trim() || null, level: fd.get("level") || null };
    const saved = await ctx.act(() => ctx.api.saveProgressNote(row), t("saved"));
    const list = S.data["pn_" + cid] || []; S.data["pn_" + cid] = [saved, ...list.filter((n) => n.id !== saved.id)];
    S.ui.pnOpen = null; ctx.render();
    if (kind === "month") { S.ui.pnLast = saved.id; }
  }),
  async pnPrint(ctx, el) {
    const { S } = ctx; const pool = el.dataset.cid === "family" ? (S.data.myNotes || []) : (S.data["pn_" + el.dataset.cid] || []);
    const n = pool.find((x) => x.id === el.dataset.id); if (n) printReport(ctx, n);
  },
};
