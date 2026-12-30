// Prüfung alle 3 Monate: wer fällig ist, sieht die Lehrkraft (Hinweis) und die Rezeption (Ergebnis eintragen).
// Ergebnis besser als das Niveau vorher → Zertifikat + 10 % Bonus für die Lehrkraft (also 50 %), sonst 5 % (45 %).
// Der Bonus gilt ab dem Prüfungstag bis zur nächsten Prüfung (3 Monate später).
import { esc, icon, todayISO, toast, once } from "../ui.js";
import { LEVELS, levelBadge, testLink } from "./placement-field.js";
import { inviteMsg, parentMsg } from "./student-msg.js";

export function loadDue(ctx) { ctx.load("examsDue", () => ctx.api.examsDue().catch(() => [])); }
const dmy = (iso) => String(iso || "").split("-").reverse().join(".");
export const better = (a, b) => LEVELS.indexOf(b) > LEVELS.indexOf(a);

// Hinweis-Karten. who = "teacher" (nur Hinweis) oder "desk" (Ergebnis eintragen).
// Zwei Listen: "place" = noch kein Niveau (Einstufungstest jetzt), "exam" = 3 Monate nach dem letzten Test.
export function dueCard(ctx, who) {
  const all = ctx.S.data.examsDue; if (!all || !all.length) return "";
  const place = all.filter((s) => s.kind === "place"); const exam = all.filter((s) => s.kind !== "place");
  return section(ctx, who, place, "place") + section(ctx, who, exam, "exam");
}
function section(ctx, who, list, kind) {
  const { t, S } = ctx; if (!list.length) return ""; const open = S.ui.exOpen; const max = S.ui["exAll_" + kind] ? list.length : 8;
  return `<section class="card stack ex-due ${kind === "place" ? "ex-place" : ""}">
    <h3>${icon(kind === "place" ? "star" : "trophy", 18)} ${esc(t(kind === "place" ? "pl_title" : "ex3_title", { n: list.length }))}</h3>
    <small class="muted">${esc(t(kind === "place" ? (who === "desk" ? "pl_hint_desk" : "pl_hint_teacher") : (who === "desk" ? "ex3_hint_desk" : "ex3_hint_teacher")))}</small>
    <div class="list">${list.slice(0, max).map((s) => `<div class="item ex-row ${open === s.id ? "on" : ""}">
      <div class="row spread wrap">
        <span class="grow"><b>${esc(s.name)}</b> ${levelBadge(s)}<br><small class="muted">${esc(s.course)}${kind === "exam" ? " · " + esc(t("ex3_since", { m: s.months })) : ""}${s.last_exam ? " · " + esc(t("ex3_last", { d: dmy(s.last_exam) })) : ""}</small></span>
        ${who === "desk" ? `<span class="row wrap ex-btns">
            <span class="pill ${s.has_app ? "green" : "red"}">${esc(t(s.has_app ? "pl_has_app" : "pl_no_app"))}</span>
            ${kind === "place" ? `<button class="btn green-btn sm" data-act="exInvite" data-id="${esc(s.id)}">${icon("chat", 15)} ${esc(t("pl_send_access"))}</button>`
              : `<button class="btn sm ${s.exam_open ? "" : "ghost"}" data-act="exOpenApp" data-id="${esc(s.id)}" ${s.has_app ? "" : "disabled"}>${icon("lock", 15)} ${esc(t(s.exam_open ? "ex3_is_open" : "ex3_open_app"))}</button>`}
            <button class="btn ghost sm" data-act="exOpen" data-id="${esc(s.id)}">${icon("edit", 15)} ${esc(t(kind === "place" ? "pl_enter_hand" : "ex3_enter"))}</button>
          </span>` : `<span class="pill ${s.has_app ? "gold" : "red"}">${esc(t(kind === "place" ? (s.has_app ? "pl_due" : "pl_no_app") : "ex3_due"))}</span>`}
      </div>
      ${who === "desk" && open === s.id ? (kind === "place" ? placeForm(ctx, s) : examForm(ctx, s)) : ""}
    </div>`).join("")}</div>
    ${list.length > max ? `<button class="btn ghost sm" data-act="exAll" data-k="${kind}">${esc(t("pl_more", { n: list.length - max }))}</button>` : ""}
  </section>`;
}

function placeForm(ctx, s) {
  const { t } = ctx;
  return `<form class="stack pn-form" data-form="plSave" data-id="${esc(s.id)}">
    <div class="grid2">
      <label for="pl-level">${esc(t("lvl_level"))}<select id="pl-level"><option value="">–</option>${LEVELS.map((x) => `<option value="${x}">${x === "A0" ? "A0 · " + esc(t("lvl_beginner")) : x}</option>`).join("")}</select></label>
      <label for="pl-src">${esc(t("lvl_how"))}<select id="pl-src"><option value="test">${esc(t("lvl_test"))}</option><option value="oral">${esc(t("lvl_oral"))}</option></select></label>
    </div>
    <a class="btn ghost sm" href="${esc(testLink(s.teacher))}" target="_blank" rel="noopener">${icon("check", 15)} ${esc(t("lvl_open_test"))}</a>
    <div class="row"><button class="btn green-btn sm" type="submit">${icon("check", 15)} ${esc(t("save"))}</button><button class="btn ghost sm" type="button" data-act="exOpen" data-id="">${esc(t("cancel"))}</button></div>
  </form>`;
}

function examForm(ctx, s) {
  const { t, S } = ctx; const pick = S.ui.exLevel || s.level || "";
  const up = s.level && pick && better(s.level, pick);
  return `<form class="stack pn-form" data-form="exSave" data-id="${esc(s.id)}">
    <div class="grid2">
      <label>${esc(t("ex3_before"))}<input value="${esc(s.level || "–")}" disabled></label>
      <label for="ex-level">${esc(t("ex3_after"))}<select id="ex-level" data-change="exLevel"><option value="">–</option>${LEVELS.map((x) => `<option ${x === pick ? "selected" : ""}>${x}</option>`).join("")}</select></label>
    </div>
    ${pick ? `<p class="desk-warn ${up ? "ex-up" : ""}">${up ? "🎓 " + esc(t("ex3_up", { a: s.level, b: pick })) : "• " + esc(t("ex3_same"))}</p>` : ""}
    <label class="inline" for="ex-cam"><input id="ex-cam" type="checkbox" required> ${esc(t("ex3_camera"))}</label>
    <label>${esc(t("pn_note"))}<input name="note" maxlength="200"></label>
    <div class="row"><button class="btn green-btn sm" type="submit">${icon("check", 15)} ${esc(t("save"))}</button><button class="btn ghost sm" type="button" data-act="exOpen" data-id="">${esc(t("cancel"))}</button></div>
  </form>`;
}

// Zertifikat (Arabisch + Französisch), zum Drucken oder als PDF
export function printCertificate(ctx, e) {
  const base = location.href.split("#")[0];
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(e.name)} – ${esc(e.level_after)}</title><link rel="stylesheet" href="${new URL("css/fonts.css", base).href}">
  <style>body{font-family:Tajawal,Arial,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#0e1626}.cert{border:6px double #b8892b;border-radius:18px;padding:34px 28px;text-align:center}.fr{direction:ltr;color:#667;font-size:14px}h1{font-size:34px;margin:10px 0 0;color:#0e2a5c}.name{font-size:30px;font-weight:700;margin:18px 0 6px}.lv{display:inline-block;background:#0e2a5c;color:#fff;border-radius:99px;padding:6px 22px;font-size:26px;font-weight:700;margin:10px 0}.sig{margin-top:44px;display:flex;justify-content:space-between;color:#666}@media print{button{display:none}}</style></head><body>
  <div class="cert">
    <img src="${new URL("assets/logo-wide.jpg", base).href}" alt="" style="height:70px">
    <h1>شهادة المستوى</h1><div class="fr">Certificat de niveau</div>
    <p>يشهد مركز غراتس للغات بأن <span class="fr">Graz Language Center certifie que</span></p>
    <div class="name">${esc(e.name)}</div>
    <p>نجح(ت) في امتحان المستوى بتاريخ ${dmy(e.day)} <span class="fr">a réussi l'examen de niveau le ${dmy(e.day)}</span></p>
    <div class="lv">${esc(e.level_after)}</div>
    <p>${esc(e.course || "")}${e.teacher ? " · " + esc(e.teacher) : ""}</p>
    <div class="sig"><span>توقيع الأستاذ <span class="fr">Enseignant</span></span><span>الإدارة <span class="fr">Direction</span></span></div>
    <p class="fr">Graz Language Center · Dakhla · ${esc((ctx.CONFIG?.CONTACT_PHONES || []).join(" · "))}</p>
  </div>
  <p><button onclick="print()">طباعة / PDF</button></p></body></html>`;
  const w = window.open("", "_blank");
  if (w) { w.document.write(html); w.document.close(); } else toast(ctx.t("rc_popup"));
}

export const examActions = {
  exOpen(ctx, el) { ctx.S.ui.exOpen = el.dataset.id && ctx.S.ui.exOpen !== el.dataset.id ? el.dataset.id : null; ctx.S.ui.exLevel = null; ctx.render(); },
  exLevel(ctx, el) { ctx.S.ui.exLevel = el.value; ctx.render(); },
  exSave: once(async (ctx, f) => {
    const { S, t } = ctx; const s = (S.data.examsDue || []).find((x) => x.id === f.dataset.id); if (!s) return;
    const level = f.querySelector("#ex-level").value; if (!LEVELS.includes(level)) { toast(t("lvl_missing")); return; }
    const res = await ctx.act(() => ctx.api.saveLevelExam({ student_id: s.id, level_after: level, note: f.querySelector("input[name=note]").value.trim() || null }), t("saved"));
    S.data.examsDue = S.data.examsDue.filter((x) => x.id !== s.id); S.ui.exOpen = null; S.ui.exLevel = null;
    S.ui.exDone = { ...res, name: s.name, course: s.course, teacher: s.teacher };
    if (S.data.pay) { const r = S.data.pay.students.find((x) => x.id === s.id); if (r) Object.assign(r, { level, share: 40 + res.bonus }); }
    ctx.render();
  }),
  async exInvite(ctx, el) {
    const s = (ctx.S.data.examsDue || []).find((x) => x.id === el.dataset.id); if (s) await sendAccess(ctx, s.course_id, s.name, s.phone, s);
  },
  async exOpenApp(ctx, el) {
    const s = (ctx.S.data.examsDue || []).find((x) => x.id === el.dataset.id); if (!s) return;
    await ctx.act(() => ctx.api.openExam(s.id), ctx.t("ex3_opened")); s.exam_open = true; ctx.render();
  },
  exAll(ctx, el) { ctx.S.ui["exAll_" + el.dataset.k] = true; ctx.render(); },
  plSave: once(async (ctx, f) => {
    const { S, t } = ctx; const s = (S.data.examsDue || []).find((x) => x.id === f.dataset.id); if (!s) return;
    const level = f.querySelector("#pl-level").value; if (!LEVELS.includes(level)) { toast(t("lvl_missing")); return; }
    await ctx.act(() => ctx.api.savePlacementLevel({ student_id: s.id, level, level_source: f.querySelector("#pl-src").value }), t("saved"));
    S.data.examsDue = S.data.examsDue.filter((x) => x.id !== s.id); S.ui.exOpen = null; ctx.render();
  }),
  exCert(ctx) { if (ctx.S.ui.exDone) printCertificate(ctx, ctx.S.ui.exDone); },
  exDoneClose(ctx) { ctx.S.ui.exDone = null; ctx.render(); },
};

// App-Zugang + Test per WhatsApp: Konto anlegen (falls nötig), Einladungslink, Nachricht auf Arabisch
const waNum = (p) => { let d = String(p || "").replace(/\D/g, ""); if (d.startsWith("00")) d = d.slice(2); if (d.length === 10 && d.startsWith("0")) d = "212" + d.slice(1); else if (d.length === 9 && /^[5-7]/.test(d)) d = "212" + d; return d; };
export async function sendAccess(ctx, courseId, name, phone, st = {}) {
  if (!courseId) { toast(ctx.t("pl_need_group")); return; }
  const list = await ctx.act(() => ctx.api.importCourseStudents(courseId)); const x = (list || []).find((y) => y.name === name);
  if (!x || x.error) { toast(ctx.t("err_generic")); return; }
  const link = x.token ? `${location.origin}${location.pathname.replace(/demo\.html$/, "index.html")}#invite=${x.token}` : `${location.origin}${location.pathname}`;
  const base = `${location.origin}${location.pathname.replace(/demo\.html$/, "index.html")}`;
  const text = inviteMsg({ ...st, name }, { name: st.course || "" }, x.username, link, !x.token) + parentMsg({ ...st, name }, x.parent, x.parent?.token ? `${base}#invite=${x.parent.token}` : base);
  ctx.S.ui.lastInvite = { name, username: x.username, text, ph: waNum(phone || x.phone) }; ctx.render();
}
export function inviteBar(ctx) {
  const { t, S } = ctx; const x = S.ui.lastInvite; if (!x) return "";
  return `<div class="card stack rc-bar ex-pass">
    <span>${icon("send", 16)} ${esc(t("pl_invite_ready", { n: x.name, u: x.username }))}</span>
    <span class="row wrap">${x.ph ? `<a class="btn green-btn sm" href="https://wa.me/${esc(x.ph)}?text=${encodeURIComponent(x.text)}" target="_blank" rel="noopener">${icon("chat", 15)} WhatsApp</a>` : `<small class="muted">${esc(t("pay_no_phone"))}</small>`}
      <button class="btn ghost sm" data-act="exInviteCopy">${esc(t("copy"))}</button><button class="icon-btn" data-act="exInviteClose" aria-label="${esc(t("cancel"))}">${icon("close", 18)}</button></span>
  </div>`;
}
export const inviteActions = {
  async exInviteCopy(ctx) { try { await navigator.clipboard.writeText(ctx.S.ui.lastInvite.text); toast(ctx.t("copied"), "ok"); } catch (e) { toast(ctx.t("copy_failed")); } },
  exInviteClose(ctx) { ctx.S.ui.lastInvite = null; ctx.render(); },
};

// Nach dem Speichern: Ergebnis + Zertifikat
export function doneBar(ctx) {
  const { t, S } = ctx; const e = S.ui.exDone; if (!e) return "";
  return `<div class="card row wrap spread rc-bar ${e.passed ? "ex-pass" : ""}">
    <span>${e.passed ? "🎓 " + esc(t("ex3_done_pass", { n: e.name, b: e.level_after })) : "✓ " + esc(t("ex3_done_same", { n: e.name }))}</span>
    <span class="row">${e.passed ? `<button class="btn green-btn sm" data-act="exCert">${icon("download", 15)} ${esc(t("ex3_cert"))}</button>` : ""}<button class="icon-btn" data-act="exDoneClose" aria-label="${esc(t("cancel"))}">${icon("close", 18)}</button></span>
  </div>`;
}
