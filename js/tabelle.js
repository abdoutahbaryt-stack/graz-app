// Schul-Tabelle: Schülerkartei, Gruppen, Zahlungen und Fälligkeiten – direkt mit der App-Datenbank verbunden.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
import { CONFIG, DEMO } from "./config.js";
import { esc, icon, toast, todayISO, downloadFile, nameHit } from "./ui.js";
import { makeAudit, auditSeen, markAuditSeen } from "./audit.js";

// ---------- Sprache (Arabisch zuerst – das Team spricht Arabisch) ----------
const TL = { de: 0, en: 1, fr: 2, ar: 3 };
const TX = {
  title: ["Schul-Tabelle", "School table", "Tableau de l'école", "جدول المدرسة"],
  demo_only: ["Die Schul-Tabelle funktioniert nur mit dem echten Server.", "The school table only works with the real server.", "Le tableau ne fonctionne qu'avec le vrai serveur.", "جدول المدرسة يعمل فقط مع الخادم الحقيقي."],
  inactive: ["Inaktiv", "Inactive", "Inactif", "غير نشط"],
  no_payday: ["Kein Zahltag", "No payday", "Pas d'échéance", "بدون موعد أداء"],
  overdue_n: ["Überfällig ({n} T.)", "Overdue ({n} d)", "En retard ({n} j)", "متأخر (عدد الأيام: {n})"],
  grace_n: ["Fällig seit {n} T. (Kulanz)", "Due {n} d ago (grace)", "Dû depuis {n} j (délai)", "مستحق – عدد الأيام: {n} (مهلة)"],
  due_today: ["Heute fällig", "Due today", "À payer aujourd'hui", "مستحق اليوم"],
  in_days: ["In {n} Tagen", "In {n} days", "Dans {n} jours", "الأيام المتبقية: {n}"],
  paid: ["Bezahlt", "Paid", "Payé", "مدفوع"],
  to_app: ["Zur App", "To the app", "Vers l'appli", "إلى التطبيق"],
  reload: ["Aktualisieren", "Refresh", "Actualiser", "تحديث"],
  logout: ["Abmelden", "Sign out", "Déconnexion", "تسجيل الخروج"],
  tab_due: ["Fällig", "Due", "À payer", "المستحق"],
  tab_students: ["Schüler", "Students", "Élèves", "التلاميذ"],
  tab_groups: ["Gruppen", "Groups", "Groupes", "المجموعات"],
  tab_payments: ["Zahlungen", "Payments", "Paiements", "الأداءات"],
  tab_changes: ["Änderungen", "Changes", "Modifications", "التعديلات"],
  no_number: ["keine Nummer", "no number", "pas de numéro", "بدون رقم"],
  payment: ["Zahlung", "Payment", "Paiement", "أداء"],
  overdue: ["Überfällig", "Overdue", "En retard", "متأخر"],
  next7: ["In den nächsten 7 Tagen fällig", "Due in the next 7 days", "À payer dans les 7 jours", "مستحق خلال 7 أيام"],
  active_students: ["Aktive Schüler:innen", "Active students", "Élèves actifs", "التلاميذ النشطون"],
  expected: ["Erwartet pro Monat (alle Aktiven)", "Expected per month (all active)", "Attendu par mois (tous les actifs)", "المتوقع شهريا (كل النشطين)"],
  wa_lang: ["Sprache der WhatsApp-Nachricht:", "WhatsApp message language:", "Langue du message WhatsApp :", "لغة رسالة واتساب:"],
  nobody_overdue: ["Niemand ist überfällig. 🎉", "Nobody is overdue. 🎉", "Personne n'est en retard. 🎉", "لا أحد متأخر. 🎉"],
  soon: ["Bald fällig", "Due soon", "Bientôt dû", "مستحق قريبا"],
  nobody_soon: ["In den nächsten 7 Tagen ist niemand fällig.", "Nobody is due in the next 7 days.", "Personne ne doit payer dans les 7 jours.", "لا أحد عليه الأداء خلال 7 أيام."],
  c_group: ["Gruppe", "Group", "Groupe", "المجموعة"],
  c_name: ["Name", "Name", "Nom", "الاسم"],
  c_phone: ["Telefon", "Phone", "Téléphone", "الهاتف"],
  c_active: ["Aktiv", "Active", "Actif", "نشط"],
  c_signing: ["Anmeldung", "Sign-up", "Inscription", "التسجيل"],
  c_fee: ["Betrag (DH)", "Amount (DH)", "Montant (DH)", "المبلغ (درهم)"],
  c_last: ["Letzte Zahlung", "Last payment", "Dernier paiement", "آخر أداء"],
  c_next: ["Nächster Zahltag", "Next payday", "Prochaine échéance", "موعد الأداء القادم"],
  c_status: ["Bezahlt / Offen", "Paid / Open", "Payé / À payer", "مدفوع / مستحق"],
  c_insurance: ["Versicherung", "Insurance", "Assurance", "التأمين"],
  c_total: ["Gesamt (DH)", "Total (DH)", "Total (DH)", "المجموع (درهم)"],
  c_note: ["Notiz", "Note", "Note", "ملاحظة"],
  book_payment: ["Zahlung buchen", "Record payment", "Enregistrer un paiement", "تسجيل أداء"],
  wa_reminder: ["WhatsApp-Erinnerung", "WhatsApp reminder", "Rappel WhatsApp", "تذكير واتساب"],
  history: ["Verlauf", "History", "Historique", "السجل"],
  search: ["Name oder Telefon suchen …", "Search name or phone …", "Chercher nom ou téléphone …", "ابحث بالاسم أو الهاتف …"],
  all_groups: ["Alle Gruppen", "All groups", "Tous les groupes", "كل المجموعات"],
  only_active: ["Nur aktive", "Active only", "Actifs seulement", "النشطون فقط"],
  only_inactive: ["Nur inaktive", "Inactive only", "Inactifs seulement", "غير النشطين فقط"],
  all: ["Alle", "All", "Tous", "الكل"],
  any_status: ["Jeder Zahlungsstand", "Any payment status", "Tout statut", "كل الحالات"],
  new_student: ["Neue:r Schüler:in", "New student", "Nouvel élève", "تلميذ جديد"],
  export: ["Export", "Export", "Exporter", "تصدير"],
  count_info: ["{a} von {b} Einträgen · Änderungen in den Zellen werden sofort gespeichert.", "{a} of {b} entries · Changes in cells are saved immediately.", "{a} sur {b} entrées · Les modifications sont enregistrées immédiatement.", "{a} من {b} · التعديلات في الخانات تحفظ فورا."],
  groups_info: ["{n} Gruppen · Änderungen erscheinen sofort auch in der App.", "{n} groups · Changes appear in the app right away.", "{n} groupes · Les modifications apparaissent tout de suite dans l'appli.", "عدد المجموعات: {n} · التعديلات تظهر فورا في التطبيق."],
  new_group: ["Neue Gruppe", "New group", "Nouveau groupe", "مجموعة جديدة"],
  g_teacher: ["Lehrkraft", "Teacher", "Professeur", "الأستاذ"],
  g_days: ["Tage", "Days", "Jours", "الأيام"],
  g_time: ["Uhrzeit", "Time", "Heure", "الوقت"],
  g_price: ["Preis (DH)", "Price (DH)", "Prix (DH)", "الثمن (درهم)"],
  g_room: ["Raum", "Room", "Salle", "القاعة"],
  g_capacity: ["Plätze", "Seats", "Places", "المقاعد"],
  g_students: ["Schüler:innen", "Students", "Élèves", "التلاميذ"],
  g_month: ["Monat (DH)", "Month (DH)", "Mois (DH)", "الشهر (درهم)"],
  m_cash: ["Bar", "Cash", "Espèces", "نقدا"],
  m_transfer: ["Überweisung", "Transfer", "Virement", "تحويل"],
  m_card: ["Karte", "Card", "Carte", "بطاقة"],
  m_other: ["Sonstiges", "Other", "Autre", "أخرى"],
  month: ["Monat", "Month", "Mois", "الشهر"],
  n_payments: ["{n} Zahlungen", "{n} payments", "{n} paiements", "عدد الأداءات: {n}"],
  loading: ["Lädt …", "Loading …", "Chargement …", "جار التحميل …"],
  p_date: ["Datum", "Date", "Date", "التاريخ"],
  p_months: ["Monate", "Months", "Mois", "الأشهر"],
  p_method: ["Art", "Method", "Mode", "الطريقة"],
  no_payments: ["In diesem Monat wurden noch keine Zahlungen gebucht.", "No payments recorded this month yet.", "Aucun paiement enregistré ce mois-ci.", "لم يتم تسجيل أي أداء هذا الشهر بعد."],
  older_payments: ["Ältere Zahlungen stehen als „Letzte Zahlung“ in der Schülerliste.", "Older payments appear as “Last payment” in the student list.", "Les anciens paiements figurent comme « Dernier paiement » dans la liste.", "الأداءات القديمة تظهر كـ«آخر أداء» في لائحة التلاميذ."],
  next_payday_x: ["nächster Zahltag {d}", "next payday {d}", "prochaine échéance {d}", "موعد الأداء القادم {d}"],
  paid_on: ["Bezahlt am", "Paid on", "Payé le", "تاريخ الأداء"],
  pay_method: ["Zahlungsart", "Payment method", "Mode de paiement", "طريقة الأداء"],
  payday_moves: ["Der nächste Zahltag rückt automatisch um die gewählten Monate weiter.", "The next payday moves forward by the chosen months.", "La prochaine échéance avance automatiquement.", "موعد الأداء القادم يتقدم تلقائيا بعدد الأشهر المختارة."],
  save_payment: ["Zahlung speichern", "Save payment", "Enregistrer", "حفظ الأداء"],
  cancel: ["Abbrechen", "Cancel", "Annuler", "إلغاء"],
  please_choose: ["Bitte wählen", "Please choose", "Choisir", "المرجو الاختيار"],
  monthly_fee: ["Monatsbetrag (DH)", "Monthly fee (DH)", "Mensualité (DH)", "الواجب الشهري (درهم)"],
  first_paid: ["Erste Zahlung heute erhalten", "First payment received today", "Premier paiement reçu aujourd'hui", "تم استلام الأداء الأول اليوم"],
  insurance_opt: ["Versicherung (optional)", "Insurance (optional)", "Assurance (facultatif)", "التأمين (اختياري)"],
  eg_100: ["z. B. 100", "e.g. 100", "ex. 100", "مثلا 100"],
  create: ["Anlegen", "Create", "Créer", "إضافة"],
  signed_up_total: ["Angemeldet {d} · Gesamt bezahlt {a} DH", "Signed up {d} · Total paid {a} DH", "Inscrit le {d} · Total payé {a} DH", "تاريخ التسجيل: {d} · مجموع المدفوع {a} درهم"],
  payments_here: ["Zahlungen in der Schul-Tabelle", "Payments in the school table", "Paiements dans le tableau", "الأداءات في جدول المدرسة"],
  months_n: ["{n} Monat(e)", "{n} month(s)", "{n} mois", "عدد الأشهر: {n}"],
  none_yet: ["Noch keine. Frühere Zahlungen stammen aus Google Sheets.", "None yet. Earlier payments came from Google Sheets.", "Aucun. Les paiements antérieurs viennent de Google Sheets.", "لا شيء بعد. الأداءات السابقة من Google Sheets."],
  really_delete: ["Wirklich löschen? Nochmal klicken", "Really delete? Click again", "Vraiment supprimer ? Cliquer encore", "هل تريد الحذف فعلا؟ اضغط مرة أخرى"],
  delete_entry: ["Eintrag löschen", "Delete entry", "Supprimer", "حذف"],
  tip_inactive: ["Tipp: Wer aufhört, besser auf „inaktiv“ setzen statt löschen.", "Tip: set people who stop to “inactive” instead of deleting.", "Astuce : mettre « inactif » plutôt que supprimer.", "نصيحة: من توقف، الأفضل جعله «غير نشط» بدل الحذف."],
  close: ["Schließen", "Close", "Fermer", "إغلاق"],
  name_empty: ["Der Name darf nicht leer sein.", "The name can't be empty.", "Le nom ne peut pas être vide.", "لا يمكن ترك الاسم فارغا."],
  save_failed: ["Konnte nicht speichern: ", "Could not save: ", "Enregistrement impossible : ", "تعذر الحفظ: "],
  saved: ["Gespeichert", "Saved", "Enregistré", "تم الحفظ"],
  reminded: ["Erinnert {d}", "Reminded {d}", "Rappelé le {d}", "تم التذكير {d}"],
  refreshed: ["Aktualisiert", "Refreshed", "Actualisé", "تم التحديث"],
  bad_date: ["Dieses Datum kann nicht stimmen.", "This date cannot be right.", "Cette date ne peut pas être correcte.", "هذا التاريخ غير صحيح."],
  deleted: ["Gelöscht", "Deleted", "Supprimé", "تم الحذف"],
  group_created: ["Gruppe angelegt – jetzt Namen eintragen", "Group created – now enter a name", "Groupe créé – saisis un nom", "تمت إضافة المجموعة – أدخل الاسم الآن"],
  payment_saved: ["Zahlung gespeichert – nächster Zahltag {d}", "Payment saved – next payday {d}", "Paiement enregistré – prochaine échéance {d}", "تم حفظ الأداء – الموعد القادم {d}"],
  created: ["Angelegt", "Created", "Créé", "تمت الإضافة"],
  error: ["Fehler: ", "Error: ", "Erreur : ", "خطأ: "],
  username: ["Benutzername", "Username", "Identifiant", "اسم المستخدم"],
  password: ["Passwort", "Password", "Mot de passe", "كلمة السر"],
  sign_in: ["Anmelden", "Sign in", "Se connecter", "دخول"],
  login_hint: ["Nur mit Zahlungs-Freigabe. Gleiche Zugangsdaten wie in der App.", "Only with payment access. Same login as the app.", "Uniquement avec l'accès aux paiements. Mêmes identifiants que l'appli.", "فقط لمن لديه صلاحية الأداءات. نفس بيانات الدخول للتطبيق."],
  wrong_login: ["Benutzername oder Passwort stimmt nicht.", "Wrong username or password.", "Identifiant ou mot de passe incorrect.", "اسم المستخدم أو كلمة السر غير صحيحة."],
  no_access: ["Kein Zugriff: nur für Personen mit Zahlungs-Freigabe.", "No access: payment access required.", "Pas d'accès : réservé aux personnes autorisées.", "ليست لديك صلاحية: فقط لمن لديه صلاحية الأداءات."],
  load_error: ["Fehler beim Laden: ", "Loading error: ", "Erreur de chargement : ", "خطأ في التحميل: "],
  first_payment: ["Erste Zahlung", "First payment", "Premier paiement", "الأداء الأول"],
  yes: ["Ja", "Yes", "Oui", "نعم"],
  no: ["Nein", "No", "Non", "لا"],
};
let TLang = (() => { try { return localStorage.getItem("glc-lang"); } catch (e) { return null; } })() || "ar";
if (!(TLang in TL)) TLang = "ar";
function L(k, vars) {
  let s = TX[k] ? TX[k][TL[TLang]] || TX[k][0] : k;
  if (vars) Object.entries(vars).forEach(([a, b]) => (s = s.replaceAll("{" + a + "}", b)));
  return s;
}
function setTLang(l) {
  if (!(l in TL)) return; TLang = l;
  try { localStorage.setItem("glc-lang", l); } catch (e) { /* egal */ }
  document.documentElement.lang = l; document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
  document.title = L("title") + " · Graz Language Center";
}
setTLang(TLang);

const root = document.getElementById("root");
if (DEMO) { root.innerHTML = `<div class="tb-login"><div class="card"><h2>${L("title")}</h2><p class="muted">${L("demo_only")}</p></div></div>`; throw new Error("demo"); }
const sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
const must = ({ data, error }) => { if (error) throw error; return data; };

const S = { me: null, tab: "due", courses: [], students: [], payments: null, payMonth: todayISO().slice(0, 7),
  q: "", fCourse: "", fActive: "active", fPay: "", sort: { k: "name", dir: 1 }, modal: null, waLang: localStorage.getItem("glc-wa") || "ar" };

// ---------- Hilfen ----------
const today = () => todayISO();
const days = (a, b) => Math.round((new Date(a + "T12:00:00") - new Date(b + "T12:00:00")) / 864e5);
const dmy = (iso) => iso ? iso.slice(8, 10) + "." + iso.slice(5, 7) + "." + iso.slice(0, 4) : "";
const money = (v) => v == null || v === "" ? "" : Number(v).toLocaleString(TLang === "ar" ? "ar-MA" : TLang === "de" ? "de-AT" : TLang, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const courseById = (id) => S.courses.find((c) => c.id === id);
function status(s) {
  if (!s.active) return { k: "inactive", l: L("inactive"), c: "outline" };
  if (!s.next_payday) return { k: "none", l: L("no_payday"), c: "outline" };
  const d = days(s.next_payday, today());
  if (d < -(S.grace ?? 5)) return { k: "overdue", l: L("overdue_n", { n: -d }), c: "red" };
  if (d < 0) return { k: "soon", l: L("grace_n", { n: -d }), c: "gold" };
  if (d === 0) return { k: "soon", l: L("due_today"), c: "gold" };
  if (d <= 7) return { k: "soon", l: L("in_days", { n: d }), c: "gold" };
  return { k: "paid", l: L("paid"), c: "green" };
}
function intlPhone(p) {
  let d = String(p || "").replace(/\D/g, ""); if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 10 && d.startsWith("0")) d = "212" + d.slice(1);
  else if (d.length === 9 && /^[5-7]/.test(d)) d = "212" + d;
  return d;
}
const WA = {
  ar: (s, c) => `السلام عليكم، تذكير من مركز غراتس للغات بالداخلة: موعد أداء واجب الشهر الخاص بـ ${s.name} هو ${dmy(s.next_payday)}. المبلغ: ${money(s.monthly_fee ?? c?.price)} درهم. شكرا لكم!`,
  fr: (s, c) => `Bonjour, petit rappel du Graz Language Center Dakhla : le paiement mensuel de ${s.name} est prévu le ${dmy(s.next_payday)}. Montant : ${money(s.monthly_fee ?? c?.price)} DH. Merci !`,
  de: (s, c) => `Guten Tag, eine Erinnerung vom Graz Language Center Dakhla: Die Monatsgebühr für ${s.name} ist am ${dmy(s.next_payday)} fällig. Betrag: ${money(s.monthly_fee ?? c?.price)} DH. Vielen Dank!`,
  en: (s, c) => `Hello, a reminder from Graz Language Center Dakhla: the monthly fee for ${s.name} is due on ${dmy(s.next_payday)}. Amount: ${money(s.monthly_fee ?? c?.price)} DH. Thank you!`,
};

// ---------- Laden ----------
async function loadAll() {
  [S.courses, S.students] = await Promise.all([
    sb.from("courses").select("*").order("name").then(must),
    sb.from("registry_students").select("*").order("name").then(must),
  ]);
  const st = await sb.from("finance_settings").select("grace_days").eq("id", 1).maybeSingle();
  S.grace = st.data?.grace_days ?? 5;
}
async function loadPayments() {
  const [y, m] = S.payMonth.split("-").map(Number);
  const from = `${S.payMonth}-01`, to = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
  S.payments = await sb.from("registry_payments").select("*").gte("paid_on", from).lt("paid_on", to).order("paid_on", { ascending: false }).then(must);
}

// ---------- Ansichten ----------
function shell(body) {
  const overdue = S.students.filter((s) => status(s).k === "overdue").length;
  return `<div class="tb-shell">
    <header class="tb-top"><img src="assets/logo-wide.jpg" alt=""><h1>${L("title")}</h1><span class="grow"></span>
      <span class="tb-langs">${[["ar", "العربية"], ["fr", "FR"], ["en", "EN"], ["de", "DE"]].map(([k, l]) => `<button class="chip ${TLang === k ? "on" : ""}" data-act="lang" data-k="${k}">${l}</button>`).join("")}</span>
      <span class="tb-user">${esc(S.me.display_name)}</span>
      <a class="btn ghost" href="./">${icon("home", 16)} ${L("to_app")}</a>
      <button class="btn ghost" data-act="reload" title="${L("reload")}">${icon("calendar", 16)} ${L("reload")}</button>
      <button class="icon-btn" data-act="logout" title="${L("logout")}" aria-label="${L("logout")}">${icon("logout", 20)}</button></header>
    <nav class="tb-tabs">${[["due", "bell", L("tab_due")], ["students", "users", L("tab_students")], ["groups", "school", L("tab_groups")], ["payments", "wallet", L("tab_payments")], ...(S.me.can_finance ? [["changes", "book", L("tab_changes")]] : [])].map(([k, ic, l]) => `<button class="${S.tab === k ? "on" : ""}" data-act="tab" data-k="${k}">${icon(ic, 17)} ${l}${k === "due" && overdue ? `<span class="cnt">${overdue}</span>` : ""}</button>`).join("")}</nav>
    <main class="tb-main">${body}</main>
  </div>${S.modal ? modal() : ""}`;
}

function dueView() {
  const act = S.students.filter((s) => s.active);
  const over = act.filter((s) => ["overdue", "none"].includes(status(s).k)).sort((a, b) => (a.next_payday || "").localeCompare(b.next_payday || ""));
  const soon = act.filter((s) => status(s).k === "soon").sort((a, b) => a.next_payday.localeCompare(b.next_payday));
  const fee = (s) => Number(s.monthly_fee ?? courseById(s.course_id)?.price ?? 0);
  const expected = act.reduce((t, s) => t + fee(s), 0);
  const row = (s) => { const st = status(s); const c = courseById(s.course_id); return `<div class="due-row">
      <span class="status-dot ${st.k === "overdue" ? "overdue" : "soon"}"></span>
      <span class="grow"><b>${esc(s.name)}</b><small>${esc(c?.name || "–")} · ${esc(s.phone || L("no_number"))}</small></span>
      <span class="num"><b>${money(fee(s))} DH</b><br><span class="pill ${st.c}">${esc(st.l)}</span></span>
      <span class="acts"><button class="btn" data-act="pay" data-id="${s.id}">${icon("wallet", 16)} ${L("payment")}</button>${intlPhone(s.phone) && Number(s.monthly_fee ?? c?.price) > 0 ? `<a class="btn ghost wa" data-act="wa" data-id="${s.id}" href="https://wa.me/${intlPhone(s.phone)}?text=${encodeURIComponent(WA[S.waLang](s, c))}" target="_blank" rel="noopener">${icon("chat", 16)} WhatsApp</a>` : ""}</span>
    </div>`; };
  return `
    <div class="tb-tiles">
      <div class="tile red">${icon("bell", 20)}<b>${over.length}</b><small>${L("overdue")} · ${money(over.reduce((t, s) => t + fee(s), 0))} DH</small></div>
      <div class="tile gold">${icon("calendar", 20)}<b>${soon.length}</b><small>${L("next7")}</small></div>
      <div class="tile green">${icon("users", 20)}<b>${act.length}</b><small>${L("active_students")}</small></div>
      <div class="tile navy">${icon("wallet", 20)}<b>${money(expected)} DH</b><small>${L("expected")}</small></div>
    </div>
    <div class="tb-bar"><span class="tb-info">${L("wa_lang")}</span>${[["ar", "العربية"], ["fr", "Français"], ["de", "Deutsch"], ["en", "English"]].map(([k, l]) => `<button class="chip ${S.waLang === k ? "on" : ""}" data-act="waLang" data-k="${k}">${l}</button>`).join("")}</div>
    <h3 class="sub">${icon("bell", 15)} ${L("overdue")} (${over.length})</h3>
    ${over.length ? `<div class="due-list">${over.map(row).join("")}</div>` : `<div class="empty"><p>${L("nobody_overdue")}</p></div>`}
    <h3 class="sub">${icon("calendar", 15)} ${L("soon")} (${soon.length})</h3>
    ${soon.length ? `<div class="due-list">${soon.map(row).join("")}</div>` : `<div class="empty"><p>${L("nobody_soon")}</p></div>`}`;
}

function filtered() {
  const q = S.q.toLowerCase();
  let list = S.students.filter((s) =>
    (!S.fCourse || s.course_id === S.fCourse) &&
    (S.fActive === "all" || (S.fActive === "active" ? s.active : !s.active)) &&
    (!S.fPay || status(s).k === S.fPay) &&
    (!q || nameHit(s.name, q) || (s.phone || "").includes(q.replace(/\D/g, "") || q)));
  const { k, dir } = S.sort;
  const val = (s) => k === "course" ? courseById(s.course_id)?.name || "" : k === "status" ? s.next_payday || "9999" : s[k] ?? "";
  return list.sort((a, b) => { const x = val(a), y = val(b); return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), TLang, { numeric: true })) * dir; });
}
const COLS = [["course", "c_group", "w-group"], ["name", "c_name", "w-name"], ["phone", "c_phone", "w-phone"], ["active", "c_active", "w-small"], ["signing_date", "c_signing", "w-date"], ["monthly_fee", "c_fee", "w-money"], ["last_payment", "c_last", "w-date"], ["next_payday", "c_next", "w-date"], ["status", "c_status", "w-small"], ["insurance", "c_insurance", "w-small"], ["total_paid", "c_total", "w-money"], ["whatsapp_note", "WhatsApp", "w-note"], ["notes", "c_note", "w-note"]];
function cell(s, k) {
  const id = s.id, v = s[k];
  const inp = (type, extra = "") => `<input id="c-${id}-${k}" data-f="${k}" data-id="${id}" type="${type}" value="${esc(v ?? "")}" ${extra}>`;
  switch (k) {
    case "course": return `<select id="c-${id}-course" data-f="course_id" data-id="${id}"><option value="">–</option>${S.courses.map((c) => `<option value="${c.id}" ${c.id === s.course_id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select>`;
    case "active": return `<input id="c-${id}-active" data-f="active" data-id="${id}" type="checkbox" ${s.active ? "checked" : ""} aria-label="${L("c_active")}">`;
    case "signing_date": case "last_payment": case "next_payday": return inp("date");
    case "monthly_fee": case "total_paid": return inp("number", 'step="10" inputmode="decimal"');
    case "status": { const st = status(s); return `<span class="st"><span class="pill ${st.c}" data-status="${id}">${esc(st.l)}</span></span>`; }
    default: return inp("text", k === "name" ? "required" : "");
  }
}
function studentRow(s, i) {
  const st = status(s).k; const c = courseById(s.course_id); const ph = intlPhone(s.phone);
  return `<tr id="r-${s.id}" class="${st === "overdue" ? "overdue" : st === "soon" ? "soon" : st === "inactive" ? "inactive" : ""}">
    <td class="rn sticky">${i + 1}</td>
    ${COLS.map(([k], ci) => `<td class="${ci === 1 ? "sticky2" : ""}">${cell(s, k)}</td>`).join("")}
    <td><span class="acts"><button class="icon-btn" data-act="pay" data-id="${s.id}" title="${L("book_payment")}" aria-label="${L("book_payment")}">${icon("wallet", 17)}</button>${ph && Number(s.monthly_fee ?? c?.price) > 0 ? `<a class="icon-btn wa" data-act="wa" data-id="${s.id}" href="https://wa.me/${ph}?text=${encodeURIComponent(WA[S.waLang](s, c))}" target="_blank" rel="noopener" title="${L("wa_reminder")}" aria-label="${L("wa_reminder")}">${icon("chat", 17)}</a>` : ""}<button class="icon-btn subtle" data-act="hist" data-id="${s.id}" title="${L("history")}" aria-label="${L("history")}">${icon("book", 17)}</button></span></td>
  </tr>`;
}
function studentsView() {
  const list = filtered();
  const arrow = (k) => S.sort.k === k ? `<span class="ar">${S.sort.dir > 0 ? "▲" : "▼"}</span>` : "";
  return `
    <div class="tb-bar">
      <input id="f-q" class="search" type="search" placeholder="${L("search")}" value="${esc(S.q)}" data-change="q" autocomplete="off">
      <select id="f-course" data-change="fCourse"><option value="">${L("all_groups")}</option>${S.courses.map((c) => `<option value="${c.id}" ${S.fCourse === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
      <select id="f-active" data-change="fActive">${[["active", L("only_active")], ["inactive", L("only_inactive")], ["all", L("all")]].map(([k, l]) => `<option value="${k}" ${S.fActive === k ? "selected" : ""}>${l}</option>`).join("")}</select>
      <select id="f-pay" data-change="fPay">${[["", L("any_status")], ["overdue", L("overdue")], ["soon", L("soon")], ["paid", L("paid")], ["none", L("no_payday")]].map(([k, l]) => `<option value="${k}" ${S.fPay === k ? "selected" : ""}>${l}</option>`).join("")}</select>
      <span class="spacer"></span>
      <button class="btn red" data-act="newStudent">${icon("plus", 16)} ${L("new_student")}</button>
      <button class="btn ghost" data-act="csv">${icon("download", 16)} ${L("export")}</button>
    </div>
    <p class="tb-info">${L("count_info", { a: list.length, b: S.students.length })}</p>
    <div class="tb-wrap"><table class="sheet"><thead><tr><th class="sticky">#</th>${COLS.map(([k, l, w], ci) => `<th class="${w} ${ci === 1 ? "sticky2" : ""}" data-act="sort" data-k="${k}">${L(l)} ${arrow(k)}</th>`).join("")}<th></th></tr></thead>
    <tbody>${list.map(studentRow).join("")}</tbody></table></div>`;
}

function groupsView() {
  const act = (cid) => S.students.filter((s) => s.active && s.course_id === cid);
  const f = (c, k, type = "text", extra = "") => `<input id="g-${c.id}-${k}" data-gf="${k}" data-id="${c.id}" type="${type}" value="${esc(c[k] ?? "")}" ${extra}>`;
  return `
    <div class="tb-bar"><span class="tb-info">${L("groups_info", { n: S.courses.length })}</span><span class="spacer"></span><button class="btn red" data-act="newGroup">${icon("plus", 16)} ${L("new_group")}</button></div>
    <div class="tb-wrap"><table class="sheet"><thead><tr><th class="sticky">#</th><th class="w-group sticky2">${L("c_group")}</th><th class="w-phone">${L("g_teacher")}</th><th class="w-phone">${L("g_days")}</th><th class="w-phone">${L("g_time")}</th><th class="w-money">${L("g_price")}</th><th class="w-small">${L("g_room")}</th><th class="w-small">${L("g_capacity")}</th><th class="w-small">${L("c_active")}</th><th class="w-small">${L("g_students")}</th><th class="w-money">${L("g_month")}</th></tr></thead>
    <tbody>${S.courses.map((c, i) => { const a = act(c.id); return `<tr>
      <td class="rn sticky">${i + 1}</td><td class="sticky2">${f(c, "name")}</td><td>${f(c, "teacher_name")}</td><td>${f(c, "days")}</td><td>${f(c, "time_range")}</td>
      <td>${f(c, "price", "number", 'step="10"')}</td><td>${f(c, "room")}</td><td>${f(c, "capacity", "number", 'min="1" max="200"')}</td>
      <td><input id="g-${c.id}-active" data-gf="active" data-id="${c.id}" type="checkbox" ${c.active !== false ? "checked" : ""} aria-label="${L("c_active")}"></td>
      <td class="num ${c.capacity && a.length >= c.capacity ? "full" : ""}">${a.length}${c.capacity ? " / " + c.capacity : ""}</td><td class="num">${money(a.reduce((t, s) => t + Number(s.monthly_fee ?? c.price ?? 0), 0))}</td></tr>`; }).join("")}</tbody></table></div>`;
}

function paymentsView() {
  const p = S.payments; const name = (id) => S.students.find((s) => s.id === id)?.name || "–";
  const sum = (p || []).reduce((t, x) => t + Number(x.amount), 0);
  const M = { cash: L("m_cash"), transfer: L("m_transfer"), card: L("m_card"), other: L("m_other") };
  return `
    <div class="tb-bar"><label class="inline" for="f-month">${L("month")} <input id="f-month" type="month" value="${S.payMonth}" data-change="payMonth"></label>
      <span class="tb-info">${p ? `${L("n_payments", { n: p.length })} · <b>${money(sum)} DH</b>` : L("loading")}</span><span class="spacer"></span>
      <button class="btn ghost" data-act="csvPay">${icon("download", 16)} ${L("export")}</button></div>
    ${!p ? `<div class="skeleton row-sk"></div>` : p.length ? `<div class="tb-wrap"><table class="sheet"><thead><tr><th>${L("p_date")}</th><th class="w-name">${L("c_name")}</th><th class="w-group">${L("c_group")}</th><th class="w-money">${L("c_fee")}</th><th class="w-small">${L("p_months")}</th><th class="w-small">${L("p_method")}</th><th class="w-note">${L("c_note")}</th></tr></thead>
      <tbody>${p.map((x) => { const s = S.students.find((y) => y.id === x.student_id); return `<tr><td class="txt">${dmy(x.paid_on)}</td><td class="txt">${esc(name(x.student_id))}</td><td class="txt">${esc(courseById(s?.course_id)?.name || "–")}</td><td class="num"><b>${money(x.amount)}</b></td><td class="num">${x.months}</td><td class="txt">${M[x.method] || x.method}</td><td class="txt">${esc(x.note || "")}</td></tr>`; }).join("")}</tbody></table></div>`
      : `<div class="empty"><p>${L("no_payments")}</p><p class="small">${L("older_payments")}</p></div>`}`;
}

// ---------- Änderungen (nur mit voller Freigabe) ----------
async function loadAudit(before) {
  let q = sb.from("registry_audit").select("*").order("at", { ascending: false }).limit(200);
  if (before) q = q.lt("at", before);
  const rows = must(await q);
  S.audit = before ? (S.audit || []).concat(rows) : rows; S.auditEnd = rows.length < 200;
  if (!before && rows[0]) markAuditSeen(rows[0].at);
}
function changesView() {
  if (!S.audit) return `<div class="skeleton row-sk"></div>`;
  const whoList = [...new Set(S.audit.map((r) => r.user_name || ""))];
  return makeAudit(TLang).html(S.audit, { courses: S.courses, lastSeen: S.auditSeen, who: S.auditWho || "", whoList, canMore: !S.auditEnd });
}

function modal() {
  const m = S.modal;
  if (m.type === "pay") {
    const s = S.students.find((x) => x.id === m.id); const c = courseById(s.course_id); const fee = s.monthly_fee ?? c?.price ?? "";
    return `<div class="tb-modal-bg" data-act="closeModal"><form class="tb-modal" data-form="pay">
      <h2>${icon("wallet", 20)} ${L("book_payment")}</h2>
      <p><b>${esc(s.name)}</b><br><span class="muted small">${esc(c?.name || "–")} · ${L("next_payday_x", { d: dmy(s.next_payday) || "–" })}</span></p>
      <div class="grid2">
        <label for="p-amt">${L("c_fee")}<input id="p-amt" type="number" step="10" value="${esc(fee)}" required></label>
        <label for="p-date">${L("paid_on")}<input id="p-date" type="date" value="${today()}" min="2025-01-01" max="${today()}" required></label>
        <label for="p-meth">${L("pay_method")}<select id="p-meth"><option value="cash">${L("m_cash")}</option><option value="transfer">${L("m_transfer")}</option><option value="card">${L("m_card")}</option><option value="other">${L("m_other")}</option></select></label>
      </div>
      <label for="p-note">${L("c_note")}<input id="p-note" maxlength="120"></label>
      <p class="muted small">${L("payday_moves")}</p>
      <div class="row"><button class="btn red" type="submit">${L("save_payment")}</button><button class="btn ghost" type="button" data-act="closeModal">${L("cancel")}</button></div>
    </form></div>`;
  }
  if (m.type === "new") {
    return `<div class="tb-modal-bg" data-act="closeModal"><form class="tb-modal" data-form="newStudent">
      <h2>${icon("plus", 20)} ${L("new_student")}</h2>
      <label for="n-name">${L("c_name")}<input id="n-name" required maxlength="80"></label>
      <div class="grid2">
        <label for="n-phone">${L("c_phone")}<input id="n-phone" inputmode="tel" maxlength="20"></label>
        <label for="n-date">${L("c_signing")}<input id="n-date" type="date" value="${today()}"></label>
      </div>
      <label for="n-course">${L("c_group")}<select id="n-course" data-change="nCourse" required><option value="">${L("please_choose")}</option>${S.courses.filter((c) => c.active !== false).map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label>
      <label for="n-fee">${L("monthly_fee")}<input id="n-fee" type="number" step="10" required></label>
      <label class="inline" for="n-paid"><input type="checkbox" id="n-paid" checked> ${L("first_paid")}</label>
      <label for="n-ins">${L("insurance_opt")}<input id="n-ins" maxlength="20" placeholder="${L("eg_100")}"></label>
      <div class="row"><button class="btn red" type="submit">${L("create")}</button><button class="btn ghost" type="button" data-act="closeModal">${L("cancel")}</button></div>
    </form></div>`;
  }
  if (m.type === "hist") {
    const s = S.students.find((x) => x.id === m.id);
    return `<div class="tb-modal-bg" data-act="closeModal"><div class="tb-modal">
      <h2>${icon("book", 20)} ${esc(s.name)}</h2>
      <p class="muted small">${L("signed_up_total", { d: dmy(s.signing_date) || "–", a: money(s.total_paid) || 0 })}</p>
      <h3 class="sub">${L("payments_here")}</h3>
      <div class="tb-hist">${m.list ? (m.list.length ? m.list.map((p) => `<div><span>${dmy(p.paid_on)}</span><span>${L("months_n", { n: p.months })}</span><b>${money(p.amount)} DH</b></div>`).join("") : `<p class="muted small">${L("none_yet")}</p>`) : `<div class="skeleton row-sk"></div>`}</div>
      <div class="danger-zone" ${S.me?.can_finance ? "" : "hidden"}><button class="btn ghost danger" data-act="delStudent" data-id="${s.id}">${icon("trash", 16)} ${S.armed === s.id ? L("really_delete") : L("delete_entry")}</button><p class="muted small">${L("tip_inactive")}</p></div>
      <button class="btn ghost" data-act="closeModal">${L("close")}</button>
    </div></div>`;
  }
  return "";
}

function render() {
  if (!S.me) return;
  const keep = document.activeElement?.id; const sc = document.querySelector(".tb-wrap"); const top = sc?.scrollTop, left = sc?.scrollLeft;
  const body = { due: dueView, students: studentsView, groups: groupsView, payments: paymentsView, changes: changesView }[S.tab]();
  root.innerHTML = shell(body);
  const sc2 = document.querySelector(".tb-wrap"); if (sc2 && top != null) { sc2.scrollTop = top; sc2.scrollLeft = left; }
  if (keep) { const el = document.getElementById(keep); if (el && (el.id === "f-q")) { el.focus(); el.setSelectionRange?.(el.value.length, el.value.length); } }
}
function refreshRow(s) {
  const tr = document.getElementById("r-" + s.id); if (!tr) return;
  const st = status(s); tr.className = st.k === "overdue" ? "overdue" : st.k === "soon" ? "soon" : st.k === "inactive" ? "inactive" : "";
  const pill = tr.querySelector(`[data-status="${s.id}"]`); if (pill) { pill.className = "pill " + st.c; pill.textContent = st.l; }
}

// ---------- Speichern ----------
function parse(el) {
  if (el.type === "checkbox") return el.checked;
  if (el.type === "number") return el.value === "" ? null : Number(el.value);
  const v = el.value.trim(); return v === "" ? null : v;
}
async function saveCell(el) {
  const id = el.dataset.id, f = el.dataset.f, v = parse(el);
  if (f === "name" && !v) { toast(L("name_empty"), "bad"); render(); return; }
  if (f === "last_payment" && v && (v < "2025-01-01" || v > today())) { toast(L("bad_date"), "bad"); render(); return; }
  const td = el.closest("td"); td?.classList.add("saving");
  try {
    const row = must(await sb.from("registry_students").update({ [f]: v }).eq("id", id).select().single());
    Object.assign(S.students.find((s) => s.id === id), row); refreshRow(row);
    td?.classList.remove("saving"); td?.classList.add("saved"); setTimeout(() => td?.classList.remove("saved"), 1000);
  } catch (e) { td?.classList.remove("saving"); toast(L("save_failed") + (e.message || e), "bad"); }
}
async function saveGroupCell(el) {
  const id = el.dataset.id, f = el.dataset.gf, v = parse(el);
  try { const row = must(await sb.from("courses").update({ [f]: v }).eq("id", id).select().single()); Object.assign(courseById(id), row); toast(L("saved"), "ok"); }
  catch (e) { toast(L("save_failed") + (e.message || e), "bad"); }
}
function csv(rows) { const c = (v) => { const s = String(v ?? ""); return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }; return "﻿" + rows.map((r) => r.map(c).join(",")).join("\n"); }

// ---------- Ereignisse ----------
document.addEventListener("change", async (e) => {
  const el = e.target;
  if (el.dataset.f) return saveCell(el);
  if (el.dataset.gf) return saveGroupCell(el);
  const k = el.dataset.change; if (!k) return;
  if (k === "nCourse") { const c = courseById(el.value); const fee = document.getElementById("n-fee"); if (c && fee) fee.value = c.price ?? ""; return; }
  if (k === "auditWho") { S.auditWho = el.value; return render(); }
  if (k === "payMonth") { S.payMonth = el.value || today().slice(0, 7); S.payments = null; render(); await loadPayments(); return render(); }
  S[k] = el.value; render();
});
document.addEventListener("input", (e) => { if (e.target.id === "f-q") { S.q = e.target.value; clearTimeout(S._qt); S._qt = setTimeout(render, 250); } });
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-act]"); if (!el) return;
  const a = el.dataset.act, id = el.dataset.id;
  if (a === "wa") { // Erinnerung als gesendet vermerken (wie Spalte "WhatsApp Send Date")
    const s = S.students.find((x) => x.id === id);
    const note = L("reminded", { d: dmy(today()) });
    sb.from("registry_students").update({ whatsapp_note: note }).eq("id", id).then(({ error }) => { if (!error && s) { s.whatsapp_note = note; } });
    return;
  }
  e.preventDefault();
  if (a === "tab") {
    S.tab = el.dataset.k;
    if (S.tab === "payments" && !S.payments) { render(); await loadPayments(); }
    if (S.tab === "changes") { S.auditSeen = S.auditSeen ?? auditSeen(); S.audit = null; render(); await loadAudit(); }
    return render();
  }
  if (a === "auditMore") { await loadAudit(S.audit[S.audit.length - 1].at); return render(); }
  if (a === "sort") { S.sort = { k: el.dataset.k, dir: S.sort.k === el.dataset.k ? -S.sort.dir : 1 }; return render(); }
  if (a === "lang") { setTLang(el.dataset.k); if (S.me) sb.from("profiles").update({ lang: el.dataset.k }).eq("id", S.me.id).then(() => {}); return render(); }
  if (a === "waLang") { S.waLang = el.dataset.k; try { localStorage.setItem("glc-wa", S.waLang); } catch (err) { /* egal */ } return render(); }
  if (a === "reload") { await loadAll(); S.payments = null; if (S.tab === "payments") await loadPayments(); toast(L("refreshed"), "ok"); return render(); }
  if (a === "logout") { await sb.auth.signOut(); location.reload(); return; }
  if (a === "pay") { S.modal = { type: "pay", id }; return render(); }
  if (a === "newStudent") { S.modal = { type: "new" }; return render(); }
  if (a === "hist") { S.modal = { type: "hist", id, list: null }; S.armed = null; render(); S.modal.list = await sb.from("registry_payments").select("*").eq("student_id", id).order("paid_on", { ascending: false }).then(must); return render(); }
  if (a === "closeModal") { if (el.classList.contains("tb-modal-bg") && e.target !== el) return; S.modal = null; return render(); }
  if (a === "delStudent") {
    if (S.armed !== id) { S.armed = id; return render(); }
    try { must(await sb.from("registry_students").delete().eq("id", id)); S.students = S.students.filter((s) => s.id !== id); S.modal = null; toast(L("deleted"), "ok"); render(); } catch (err) { toast(err.message, "bad"); }
    return;
  }
  if (a === "newGroup") {
    try { const row = must(await sb.from("courses").insert({ name: L("new_group"), price: 200, active: true }).select().single()); S.courses.push(row); toast(L("group_created"), "ok"); render(); } catch (err) { toast(err.message, "bad"); }
    return;
  }
  if (a === "csv") {
    const list = filtered();
    downloadFile(`schueler-${today()}.csv`, csv([COLS.map(([, l]) => L(l)),
      ...list.map((s) => [courseById(s.course_id)?.name || "", s.name, s.phone, s.active ? L("yes") : L("no"), dmy(s.signing_date), s.monthly_fee, dmy(s.last_payment), dmy(s.next_payday), status(s).l, s.insurance, s.total_paid, s.whatsapp_note, s.notes])]), "text/csv;charset=utf-8");
    return;
  }
  if (a === "csvPay") {
    const name = (sid) => S.students.find((s) => s.id === sid)?.name || "";
    downloadFile(`zahlungen-${S.payMonth}.csv`, csv([[L("p_date"), L("c_name"), L("c_fee"), L("p_months"), L("p_method"), L("c_note")], ...(S.payments || []).map((p) => [dmy(p.paid_on), name(p.student_id), p.amount, p.months, L("m_" + p.method), p.note])]), "text/csv;charset=utf-8");
  }
});
document.addEventListener("submit", async (e) => {
  const f = e.target; e.preventDefault(); const v = (id) => f.querySelector("#" + id)?.value.trim();
  const btn = f.querySelector("[type=submit]"); if (btn) btn.disabled = true;
  try {
    if (f.dataset.form === "pay") {
      const id = S.modal.id;
      const row = must(await sb.rpc("record_registry_payment", { s: id, amt: Number(v("p-amt")), d: v("p-date"), m: 1, meth: v("p-meth"), note: v("p-note") || null }));
      Object.assign(S.students.find((s) => s.id === id), row); S.modal = null; S.payments = null;
      toast(L("payment_saved", { d: dmy(row.next_payday) }), "ok"); render();
    }
    if (f.dataset.form === "newStudent") {
      const d = v("n-date") || today(); const fee = Number(v("n-fee")) || null;
      let row = must(await sb.from("registry_students").insert({ name: v("n-name"), phone: v("n-phone") || null, course_id: v("n-course") || null, signing_date: d, monthly_fee: fee, next_payday: d, insurance: v("n-ins") || null, active: true }).select().single());
      if (f.querySelector("#n-paid").checked && fee) row = must(await sb.rpc("record_desk_payment", { s: row.id, amt: fee, d: today(), meth: "cash", note: L("first_payment"), ins: Number(v("n-ins")) || null }));
      else if (Number(v("n-ins")) > 0) must(await sb.from("extra_income").insert({ kind: "insurance", name: row.name, amount: Number(v("n-ins")), paid_on: today(), student_id: row.id, created_by: S.me?.id }));
      S.students.push(row); S.modal = null; S.tab = "students"; S.q = row.name; toast(L("created"), "ok"); render();
    }
  } catch (err) { toast(L("error") + (err.message || err), "bad"); if (btn) btn.disabled = false; }
});

// ---------- Anmeldung ----------
function loginView(msg = "") {
  root.innerHTML = `<div class="tb-login"><form class="card stack" id="tb-login">
    <img src="assets/logo-wide.jpg" alt="" style="width:160px;justify-self:center;border-radius:8px">
    <div class="row" style="justify-content:center;gap:4px">${[["ar", "العربية"], ["fr", "FR"], ["en", "EN"], ["de", "DE"]].map(([k, l]) => `<button type="button" class="chip ${TLang === k ? "on" : ""}" data-lang="${k}">${l}</button>`).join("")}</div>
    <h2 style="justify-content:center">${L("title")}</h2>
    ${msg ? `<p class="pill red" style="justify-self:center">${esc(msg)}</p>` : ""}
    <label for="tl-user">${L("username")}<input id="tl-user" autocomplete="username" autocapitalize="none" required></label>
    <label for="tl-pass">${L("password")}<input id="tl-pass" type="password" autocomplete="current-password" required></label>
    <button class="btn big" type="submit">${L("sign_in")}</button>
    <p class="muted small">${L("login_hint")}</p>
  </form></div>`;
  root.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", (ev) => { ev.stopPropagation(); setTLang(b.dataset.lang); loginView(msg); }, { capture: true }));
  document.getElementById("tb-login").addEventListener("submit", async (e) => {
    e.preventDefault(); e.stopPropagation();
    const u = document.getElementById("tl-user").value.trim().toLowerCase(), p = document.getElementById("tl-pass").value;
    const { error } = await sb.auth.signInWithPassword({ email: `${u}@${CONFIG.LOGIN_DOMAIN}`, password: p });
    if (error) return loginView(L("wrong_login"));
    start();
  }, { capture: true });
}
async function start() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return loginView();
  const me = must(await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle());
  if (!me || !me.active || !(me.can_finance || me.can_registry)) { await sb.auth.signOut(); return loginView(L("no_access")); }
  S.me = me; if (me.lang && me.lang !== TLang) setTLang(me.lang);
  try { await loadAll(); } catch (e) { root.innerHTML = `<div class="tb-login"><div class="card"><p>${L("load_error")}${esc(e.message)}</p></div></div>`; return; }
  render();
}
start();
