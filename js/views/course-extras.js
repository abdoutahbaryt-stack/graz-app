// Klassenbuch (was wurde unterrichtet) und Material (Dateien/Links) pro Kurs, dazu Zertifikate.
// Lehrkräfte bearbeiten (Lehrer-Bereich), Familien sehen es unter "Schule".
import { esc, icon, toast, todayISO, fmtDate } from "../ui.js";

export function loadLog(ctx, cid) { return ctx.load("log_" + cid, () => ctx.api.lessonLog(cid)); }
export function loadMat(ctx, cid) { return ctx.load("mat_" + cid, () => ctx.api.materials(cid)); }
const day = (iso) => fmtDate(iso, { weekday: "short", day: "numeric", month: "short" });

export function logHtml(ctx, c, editable) {
  const { t, S } = ctx; const rows = S.data["log_" + c.id];
  return `
  ${editable ? `<form class="card stack" data-form="logAdd" data-id="${esc(c.id)}">
    <b>${icon("book", 16)} ${esc(t("lg_add"))}</b>
    <div class="grid3"><label for="lg-day">${esc(t("lg_day"))}<input id="lg-day" data-p type="date" value="${todayISO()}" max="${todayISO()}"></label></div>
    <label for="lg-topic">${esc(t("lg_topic"))}<textarea id="lg-topic" data-p rows="2" maxlength="500" required placeholder="${esc(t("lg_topic_ph"))}"></textarea></label>
    <label for="lg-hw">${esc(t("lg_hw"))}<input id="lg-hw" data-p maxlength="500" placeholder="${esc(t("lg_hw_ph"))}"></label>
    <button class="btn sm" type="submit">${icon("check", 15)} ${esc(t("save"))}</button>
  </form>` : ""}
  ${!rows ? `<div class="skeleton row-sk"></div>` : rows.length ? `<div class="card pay-list">${rows.map((r) => `
    <div class="pay-row lg-row"><div class="row spread"><b>${esc(day(r.day))}</b>${editable ? `<button class="icon-btn subtle" data-act="logDel" data-id="${esc(r.id)}" data-c="${esc(c.id)}" aria-label="${esc(t("delete"))}">${icon(S.ui.armed === "log" + r.id ? "check" : "trash", 16)}</button>` : ""}</div>
      <span class="lg-topic">${esc(r.topic)}</span>${r.homework ? `<small>${icon("edit", 12)} <b>${esc(t("lg_hw"))}:</b> ${esc(r.homework)}</small>` : ""}</div>`).join("")}</div>`
    : `<div class="empty"><p>${esc(t("lg_none"))}</p></div>`}`;
}

export function matHtml(ctx, c, editable) {
  const { t, S } = ctx; const rows = S.data["mat_" + c.id];
  return `
  ${editable ? `<form class="card stack" data-form="matAdd" data-id="${esc(c.id)}">
    <b>${icon("plus", 16)} ${esc(t("mt_add"))}</b>
    <label for="mt-title">${esc(t("mt_title"))}<input id="mt-title" data-p maxlength="120" required placeholder="${esc(t("mt_title_ph"))}"></label>
    <div class="grid3">
      <label for="mt-file">${esc(t("mt_file"))}<input id="mt-file" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/*,audio/*"></label>
      <label for="mt-url">${esc(t("mt_or_link"))}<input id="mt-url" data-p type="url" maxlength="400" placeholder="https://…" dir="ltr"></label>
    </div>
    <small class="muted">${esc(t("mt_hint"))}</small>
    <button class="btn sm" type="submit">${icon("check", 15)} ${esc(t("save"))}</button>
  </form>` : ""}
  ${!rows ? `<div class="skeleton row-sk"></div>` : rows.length ? `<div class="card pay-list">${rows.map((m) => `
    <div class="pay-row"><div class="pr-main">${icon(m.url ? "send" : /^audio/.test(m.mime || "") ? "bell" : /^image/.test(m.mime || "") ? "image" : "letter", 22)}
      <div class="pr-text"><b>${esc(m.title)}</b><small class="muted">${esc(day(m.created_at.slice(0, 10)))}${m.size_bytes ? " · " + Math.max(1, Math.round(m.size_bytes / 1024)) + " KB" : ""}</small></div>
      <span class="row">${m.href ? `<a class="btn ghost sm" href="${esc(m.href)}" target="_blank" rel="noopener">${icon("download", 15)} ${esc(t("mt_open"))}</a>` : ""}${editable ? `<button class="icon-btn subtle" data-act="matDel" data-id="${esc(m.id)}" data-c="${esc(c.id)}" aria-label="${esc(t("delete"))}">${icon(S.ui.armed === "mat" + m.id ? "check" : "trash", 16)}</button>` : ""}</span></div></div>`).join("")}</div>`
    : `<div class="empty"><p>${esc(t("mt_none"))}</p></div>`}`;
}

// Zertifikat (Teilnahmebestätigung) – Arabisch + Französisch, zum Drucken
export function certificate(ctx, student, course) {
  const level = (course.level || (course.name.match(/\b(A1|A2|B1|B2|C1)\b/) || [])[1] || "").trim();
  const lang = /german|deutsch|allemand/i.test(course.name + " " + (course.language || "")) ? ["الألمانية", "d'allemand"] : /english|englisch|anglais/i.test(course.name + " " + (course.language || "")) ? ["الإنجليزية", "d'anglais"] : /french|fran/i.test(course.name + " " + (course.language || "")) ? ["الفرنسية", "de français"] : ["", ""];
  const date = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  const logo = new URL("assets/logo-wide.jpg", location.href.split("#")[0]).href;
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>Certificat · ${esc(student.display_name)}</title><link rel="stylesheet" href="${new URL("css/fonts.css", location.href.split("#")[0]).href}">
  <style>@page{size:A4 landscape;margin:0}body{margin:0;font-family:Tajawal,"Readex Pro",Arial,sans-serif;color:#0e1626;background:#eef1f6}
  .c{width:297mm;height:210mm;margin:0 auto;background:#fff;position:relative;box-sizing:border-box;padding:16mm 22mm;text-align:center;display:grid;align-content:center;gap:5mm;border:6mm solid #0e2a5c;outline:1.5mm solid #f2b600;outline-offset:-10mm}
  img{height:22mm;justify-self:center}h1{margin:0;font-size:34pt}.fr{direction:ltr;color:#445}.name{font-size:30pt;font-weight:700;border-bottom:1px solid #ccd;padding-bottom:2mm;margin:0 auto;min-width:60%}
  .row{display:flex;justify-content:space-between;margin-top:12mm;color:#555}.row span{border-top:1px solid #999;padding-top:2mm;min-width:60mm}button{position:fixed;top:8px;inset-inline-start:8px;font:inherit;padding:8px 14px}
  @media print{body{background:#fff}button{display:none}}</style></head><body>
  <button onclick="print()">طباعة / Imprimer</button>
  <div class="c"><img src="${logo}" alt="">
   <h1>شهادة مشاركة</h1><div class="fr" style="font-size:18pt">Attestation de participation</div>
   <p>يشهد مركز غراتس للغات بالداخلة أن<br><span class="fr">Le Graz Language Center Dakhla atteste que</span></p>
   <p class="name">${esc(student.display_name)}</p>
   <p>قد شارك(ت) في دروس ${lang[0] ? "اللغة " + esc(lang[0]) : "اللغات"} ${level ? "– المستوى " + esc(level) : ""}<br><span class="fr">a suivi le cours ${esc(lang[1] || "de langue")}${level ? " – niveau " + esc(level) : ""} · « ${esc(course.name)} »</span></p>
   <p class="fr">Dakhla, ${esc(date)}</p>
   <div class="row"><span>الأستاذ / L'enseignant·e</span><span>الإدارة / La direction</span></div>
  </div></body></html>`;
  const w = window.open("", "_blank");
  if (w) { w.document.write(html); w.document.close(); } else toast(ctx.t("rc_popup"));
}

export const extrasActions = {
  async logAdd(ctx, f) {
    const cid = f.dataset.id; const v = (x) => f.querySelector("#" + x).value.trim();
    await ctx.act(() => ctx.api.addLessonLog({ course_id: cid, day: v("lg-day") || todayISO(), topic: v("lg-topic"), homework: v("lg-hw") || null }), ctx.t("saved"));
    f.reset(); ctx.S.data["log_" + cid] = null; loadLog(ctx, cid);
  },
  async logDel(ctx, el) {
    const k = "log" + el.dataset.id; if (ctx.S.ui.armed !== k) { ctx.S.ui.armed = k; ctx.render(); return; }
    ctx.S.ui.armed = null; await ctx.act(() => ctx.api.deleteLessonLog(el.dataset.id), ctx.t("deleted")); loadLog(ctx, el.dataset.c);
  },
  async matAdd(ctx, f) {
    const cid = f.dataset.id; const title = f.querySelector("#mt-title").value.trim(); const url = f.querySelector("#mt-url").value.trim(); const file = f.querySelector("#mt-file").files[0];
    if (!file && !url) { toast(ctx.t("mt_need"), "bad"); return; }
    if (file && file.size > 15 * 1024 * 1024) { toast(ctx.t("mt_too_big"), "bad"); return; }
    await ctx.act(() => ctx.api.addMaterial({ course_id: cid, title, url: url || null, file: file || null }), ctx.t("saved"));
    f.reset(); ctx.S.data["mat_" + cid] = null; loadMat(ctx, cid);
  },
  async matDel(ctx, el) {
    const k = "mat" + el.dataset.id; if (ctx.S.ui.armed !== k) { ctx.S.ui.armed = k; ctx.render(); return; }
    ctx.S.ui.armed = null; const m = (ctx.S.data["mat_" + el.dataset.c] || []).find((x) => x.id === el.dataset.id);
    await ctx.act(() => ctx.api.deleteMaterial(m), ctx.t("deleted")); loadMat(ctx, el.dataset.c);
  },
};
