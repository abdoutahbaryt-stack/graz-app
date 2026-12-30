// Änderungsprotokoll: zeigt, wer wann was an Schülern, Zahlungen und Gruppen geändert hat.
// Wird in der App (Zahlungen → Änderungen) und in der Schul-Tabelle benutzt. Arabisch zuerst.
import { esc, icon } from "./ui.js";

const IX = { de: 0, en: 1, fr: 2, ar: 3 };
const AX = {
  title: ["Änderungen", "Changes", "Modifications", "التعديلات"],
  hint: ["Jede Änderung an Schülern, Zahlungen und Gruppen wird automatisch gespeichert – wer, wann, vorher → nachher. Neue Einträge seit deinem letzten Besuch sind markiert.", "Every change to students, payments and groups is saved automatically – who, when, before → after. New entries since your last visit are highlighted.", "Chaque modification des élèves, paiements et groupes est enregistrée automatiquement – qui, quand, avant → après. Les nouveautés depuis ta dernière visite sont signalées.", "كل تعديل على التلاميذ والأداءات والمجموعات يحفظ تلقائيا – من، متى، قبل ← بعد. الجديد منذ زيارتك الأخيرة مميز."],
  none: ["Noch keine Änderungen.", "No changes yet.", "Aucune modification.", "لا توجد تعديلات بعد."],
  system: ["System / Import", "System / import", "Système / import", "النظام / الاستيراد"],
  new_n: ["{n} neu", "{n} new", "{n} nouveau(x)", "جديد: {n}"],
  everyone: ["Alle Personen", "Everyone", "Tout le monde", "كل الأشخاص"],
  more: ["Ältere laden", "Load older", "Charger plus", "تحميل الأقدم"],
  t_registry_students: ["Schüler", "Student", "Élève", "تلميذ"],
  t_registry_payments: ["Zahlung", "Payment", "Paiement", "أداء"],
  t_courses: ["Gruppe", "Group", "Groupe", "مجموعة"],
  a_insert_registry_students: ["neu angelegt", "created", "créé", "تمت الإضافة"],
  a_insert_registry_payments: ["Zahlung gebucht", "payment recorded", "paiement enregistré", "تم تسجيل أداء"],
  a_insert_courses: ["Gruppe angelegt", "group created", "groupe créé", "تمت إضافة المجموعة"],
  a_delete: ["gelöscht", "deleted", "supprimé", "تم الحذف"],
  a_update: ["geändert", "changed", "modifié", "تم التعديل"],
  yes: ["ja", "yes", "oui", "نعم"], no: ["nein", "no", "non", "لا"], empty: ["leer", "empty", "vide", "فارغ"],
  f_name: ["Name", "Name", "Nom", "الاسم"], f_phone: ["Telefon", "Phone", "Téléphone", "الهاتف"], f_active: ["Aktiv", "Active", "Actif", "نشط"],
  f_course_id: ["Gruppe", "Group", "Groupe", "المجموعة"], f_monthly_fee: ["Monatsbetrag", "Monthly fee", "Mensualité", "الواجب الشهري"],
  f_next_payday: ["Nächster Zahltag", "Next payday", "Prochaine échéance", "موعد الأداء القادم"], f_last_payment: ["Letzte Zahlung", "Last payment", "Dernier paiement", "آخر أداء"],
  f_signing_date: ["Anmeldung", "Sign-up", "Inscription", "التسجيل"], f_insurance: ["Versicherung", "Insurance", "Assurance", "التأمين"],
  f_total_paid: ["Gesamt bezahlt", "Total paid", "Total payé", "مجموع المدفوع"], f_whatsapp_note: ["Erinnerung", "Reminder", "Rappel", "التذكير"],
  t_extra_income: ["Einnahme", "Income", "Recette", "مدخول"], a_insert_extra_income: ["eingetragen", "added", "ajoutée", "تمت الإضافة"],
  f_part_paid: ["Teilzahlung", "Part payment", "Paiement partiel", "أداء جزئي"],
  f_notes: ["Notiz", "Note", "Note", "ملاحظة"], f_note: ["Notiz", "Note", "Note", "ملاحظة"], f_amount: ["Betrag", "Amount", "Montant", "المبلغ"],
  f_paid_on: ["Bezahlt am", "Paid on", "Payé le", "تاريخ الأداء"], f_months: ["Monate", "Months", "Mois", "الأشهر"], f_method: ["Zahlungsart", "Method", "Mode", "طريقة الأداء"],
  f_price: ["Preis", "Price", "Prix", "الثمن"], f_teacher_name: ["Lehrkraft", "Teacher", "Professeur", "الأستاذ"], f_days: ["Tage", "Days", "Jours", "الأيام"],
  f_time_range: ["Uhrzeit", "Time", "Heure", "الوقت"], f_room: ["Raum", "Room", "Salle", "القاعة"], f_stop_date: ["Stopp", "Stop", "Arrêt", "التوقف"], f_response: ["Antwort", "Response", "Réponse", "الرد"],
  m_cash: ["bar", "cash", "espèces", "نقدا"], m_transfer: ["Überweisung", "transfer", "virement", "تحويل"], m_card: ["Karte", "card", "carte", "بطاقة"], m_other: ["sonstiges", "other", "autre", "أخرى"],
};
const SKIP = new Set(["id", "created_at", "updated_at", "created_by", "profile_id", "student_id", "language", "level", "schedule"]);
const LOC = { de: "de-AT", en: "en-GB", fr: "fr-FR", ar: "ar-MA" };

export function makeAudit(lang) {
  const L = (k, v) => { let s = AX[k] ? AX[k][IX[lang] ?? 3] || AX[k][0] : k; if (v) Object.entries(v).forEach(([a, b]) => (s = s.replaceAll("{" + a + "}", b))); return s; };
  const dmy = (iso) => iso.slice(8, 10) + "." + iso.slice(5, 7) + "." + iso.slice(0, 4);
  const when = (ts) => new Date(ts).toLocaleString(LOC[lang] || "ar-MA", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  function val(k, v, courses) {
    if (v === null || v === undefined || v === "") return `<i class="muted">${esc(L("empty"))}</i>`;
    if (typeof v === "boolean") return esc(v ? L("yes") : L("no"));
    if (k === "course_id") return esc(courses.find((c) => c.id === v)?.name || "–");
    if (k === "method") return esc(L("m_" + v));
    if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) return `<span dir="ltr">${esc(dmy(v))}</span>`;
    if (["amount", "monthly_fee", "price", "total_paid", "months"].includes(k) && !isNaN(Number(v))) return `<span dir="ltr">${esc(String(Number(v)))}</span>`;
    if (k === "phone") return `<span dir="ltr">${esc(String(v))}</span>`;
    return esc(String(v));
  }
  function entry(r, courses, lastSeen) {
    const fresh = lastSeen && r.at > lastSeen;
    const ch = r.changes || {};
    let body = "";
    if (r.action === "update") {
      body = Object.entries(ch).filter(([k]) => !SKIP.has(k)).map(([k, [a, b]]) => `<li><b>${esc(L("f_" + k))}:</b> ${val(k, a, courses)} <span class="arrow">${icon("back", 12, "fwd")}</span> ${val(k, b, courses)}</li>`).join("");
    } else if (r.tbl === "registry_payments" && (r.action === "insert" || r.action === "delete")) {
      body = `<li><b>${val("amount", ch.amount, courses)} DH</b> · ${val("paid_on", ch.paid_on, courses)} · ${esc(L("f_months"))}: ${val("months", ch.months, courses)} · ${val("method", ch.method, courses)}${ch.note ? " · " + esc(ch.note) : ""}</li>`;
    } else {
      const keys = r.tbl === "extra_income" ? ["amount", "paid_on"] : r.tbl === "courses" ? ["teacher_name", "price", "days", "time_range"] : ["course_id", "phone", "monthly_fee", "next_payday"];
      body = keys.filter((k) => ch[k] !== undefined && ch[k] !== null && ch[k] !== "").map((k) => `<li><b>${esc(L("f_" + k))}:</b> ${val(k, ch[k], courses)}</li>`).join("");
    }
    const act = r.action === "insert" ? L("a_insert_" + r.tbl) : L("a_" + r.action);
    return `<div class="au-item ${fresh ? "fresh" : ""} au-${r.action}">
      <div class="au-head"><b>${esc(r.label || "–")}</b><span class="pill ${r.action === "delete" ? "red" : r.action === "insert" ? "green" : "outline"}">${esc(L("t_" + r.tbl))} · ${esc(act)}</span></div>
      ${body ? `<ul class="au-ch">${body}</ul>` : ""}
      <small class="muted">${icon("user", 12)} ${esc(r.user_name || L("system"))} · ${esc(when(r.at))}</small>
    </div>`;
  }
  return {
    L,
    html(rows, { courses = [], lastSeen = null, who = "", whoList = [], canMore = false } = {}) {
      const list = who ? rows.filter((r) => (r.user_name || "") === who) : rows;
      const n = lastSeen ? rows.filter((r) => r.at > lastSeen).length : 0;
      return `<div class="audit">
        <div class="au-top"><h3>${icon("book", 18)} ${esc(L("title"))}${n ? ` <span class="pill red">${esc(L("new_n", { n }))}</span>` : ""}</h3>
          ${whoList.length > 1 ? `<select data-change="auditWho" data-audit-who aria-label="${esc(L("everyone"))}"><option value="">${esc(L("everyone"))}</option>${whoList.map((w) => `<option value="${esc(w)}" ${w === who ? "selected" : ""}>${esc(w || L("system"))}</option>`).join("")}</select>` : ""}</div>
        <p class="muted small">${esc(L("hint"))}</p>
        ${list.length ? `<div class="au-list">${list.map((r) => entry(r, courses, lastSeen)).join("")}</div>` : `<div class="empty"><p>${esc(L("none"))}</p></div>`}
        ${canMore ? `<button class="btn ghost" data-act="auditMore">${esc(L("more"))}</button>` : ""}
      </div>`;
    },
  };
}

// Zuletzt gesehen (pro Gerät) – damit Neues markiert werden kann
const KEY = "glc-audit-seen";
export function auditSeen() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
export function markAuditSeen(ts) { try { if (ts) localStorage.setItem(KEY, ts); } catch (e) { /* egal */ } }
