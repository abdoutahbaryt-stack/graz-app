// DEMO-MODUS: gleiche Funktionen wie die echte Verbindung, aber nur im Browser gespeichert.
// Alle Namen und Inhalte hier sind erfundene Beispiele zum Ausprobieren.
import { payPreview } from "./pay-rules.js";
const KEY = "glc-demo-v22";
const STAFFROOM = "staffroom";
const uid = () => Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString();
const day = (o = 0) => { const d = new Date(Date.now() + o * 864e5); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();

const month = (o = 0) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + o); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`; };
function seed() {
  const c1 = "c-de-a1", c2 = "c-de-b1", c3 = "c-en-kids", c4 = "c-fr-a2";
  const users = [
    { id: "u-admin", username: "abdou", password: "demo1234", display_name: "Abdou Tahbaryt", role: "admin", can_finance: true, is_owner: true },
    { id: "u-sara", username: "german", password: "demo1234", display_name: "Demo Teacher German", role: "teacher", consent_at: now() },
    { id: "u-hamza", username: "english", password: "demo1234", display_name: "Demo Teacher English", role: "teacher", consent_at: now() },
    { id: "u-fr", username: "french", password: "demo1234", display_name: "Demo Teacher French", role: "teacher", lang: "fr", consent_at: now() },
    { id: "u-es", username: "spanish", password: "demo1234", display_name: "Demo Teacher Spanish", role: "teacher", consent_at: now() },
    { id: "u-eltern", username: "eltern", password: "demo1234", display_name: "Familie Beispiel (Demo)", role: "parent", phone: "0661998877" },
    { id: "u-adam", username: "adam", password: "demo1234", display_name: "Adam Beispiel (Demo)", role: "student" },
    { id: "u-lina", username: "lina", password: "demo1234", display_name: "Lina Muster (Demo)", role: "student" },
    { id: "u-rez", username: "rezeption", password: "demo1234", display_name: "Rezeption (Demo)", role: "reception", can_registry: true },
  ].map((u) => ({ lang: "de", active: true, must_change_password: false, created_at: now(), ...u }));
  return {
    users,
    courses: [
      { id: c1, name: "Deutsch A1.1 – Erwachsene", language: "Deutsch", level: "A1.1", schedule: "Mo/Mi/Fr 09:00", days: "Mon-Wed-Fri", time_range: "09:00 - 10:30", room: "Salle 3", teacher_name: "Demo Teacher German", price: 500 },
      { id: c2, name: "Deutsch A1.2 – Abend", language: "Deutsch", level: "A1.2", schedule: "Di/Do 18:00", days: "Tue-Thu-Sat", time_range: "19:30 - 21:00", room: "Salle 3", teacher_name: "Demo Teacher German", price: 500 },
      { id: c3, name: "English Kids", language: "Englisch", level: "Kids", schedule: "Sa 10:00", days: "Mon-Wed-Fri", time_range: "18:30 - 19:30", room: "Salle 1", teacher_name: "Demo Teacher English", price: 200 },
      { id: c4, name: "Français A2 – Adultes", language: "Französisch", level: "A2", schedule: "Mi 17:00", days: "Tue-Thu-Sat", time_range: "20:30 - 22:00", room: "Salle 2", teacher_name: "Demo Teacher French", price: 250 },
      { id: "c-fr-kids", name: "Français Kids", language: "Französisch", level: "Kids", schedule: "Mo/Mi 17:00", days: "Mon-Wed", time_range: "17:00 - 18:00", room: "Salle 2", teacher_name: "Demo Teacher French", price: 200 },
      { id: "c-es-ad", name: "Español A1 – Adultos", language: "Spanisch", level: "A1", schedule: "Di/Do 18:00", days: "Tue-Thu", time_range: "18:00 - 19:30", room: "Salle 4", teacher_name: "Demo Teacher Spanish", price: 300 },
      { id: "c-es-kids", name: "Español Kids", language: "Spanisch", level: "Kids", schedule: "Mi/Fr 17:00", days: "Wed-Fri", time_range: "17:00 - 18:00", room: "Salle 4", teacher_name: "Demo Teacher Spanish", price: 200 },
    ],
    course_members: [[c1, "u-adam"], [c3, "u-adam"], [c2, "u-lina"], [c1, "u-sara"], [c2, "u-sara"], [c3, "u-hamza"], [c4, "u-fr"], ["c-fr-kids", "u-fr"], ["c-es-ad", "u-es"], ["c-es-kids", "u-es"]].map(([course_id, user_id]) => ({ course_id, user_id })),
    parent_children: [{ parent_id: "u-eltern", child_id: "u-adam" }, { parent_id: "u-eltern", child_id: "u-lina" }],
    posts: [
      { id: "p5", author_id: "u-admin", kind: "post", course_id: null, title: "Unser Team: Salah Eddine", body: "Herr Salah Eddine ist Absolvent der École Supérieure de l'Éducation et de la Formation und unterrichtet Englisch. Viel Erfolg im neuen Schuljahr!", needs_ack: false, created_at: ago(5), image_path: "assets/photos/team-salaheddine.jpg" },
      { id: "p6", author_id: "u-admin", kind: "post", course_id: null, title: "Unser Team: Fatima Zahra", body: "Frau Fatima Zahra hat Englische Studien an der Universität Cadi Ayyad studiert und unterrichtet bei uns Englisch. Schön, dass du da bist!", needs_ack: false, created_at: ago(28), image_path: "assets/photos/team-fatimazahra.jpg" },
      { id: "p1", author_id: "u-admin", kind: "post", course_id: null, title: "Willkommen in der neuen App des Graz Language Center!", body: "Liebe Schülerinnen und Schüler, liebe Eltern, hier findet ihr ab jetzt alle Neuigkeiten, Hausaufgaben, Termine und Lernspiele an einem Ort. Ich freue mich auf ein tolles Schuljahr mit euch! – Abdou", needs_ack: false, created_at: ago(3), image_path: "demo" },
      { id: "p2", author_id: "u-admin", kind: "letter", course_id: c1, title: "Elternbrief: Ausflug zur Lagune", body: "Am Samstag fahren wir mit dem Kurs Deutsch A1 an die Lagune von Dakhla. Bitte bestätigt, dass ihr den Brief gelesen habt. (Demo)", needs_ack: true, created_at: ago(20) },
      { id: "p3", author_id: "u-hamza", kind: "cancel", course_id: c3, title: "English Kids fällt aus", body: "Am Samstag fällt der Unterricht aus. Nachholtermin folgt. (Demo)", needs_ack: false, created_at: ago(40) },
    ],
    post_likes: [{ post_id: "p1", user_id: "u-hamza" }, { post_id: "p1", user_id: "u-lina" }, { post_id: "p5", user_id: "u-adam" }],
    post_comments: [{ id: "cm1", post_id: "p1", user_id: "u-lina", body: "Super, danke!", created_at: ago(2) }],
    post_acks: [],
    events: [
      { id: "e1", course_id: c1, title: "Prüfung Deutsch A1", kind: "test", date: day(5), time: "09:00", place: "Raum 2" },
      { id: "e2", course_id: null, title: "Elternabend", kind: "parents", date: day(9), time: "18:30", place: "Großer Saal" },
      { id: "e3", course_id: c1, title: "Ausflug zur Lagune", kind: "trip", date: day(2), time: "08:00", place: "Treffpunkt Schule" },
    ],
    homework: [
      { id: "h1", course_id: c1, subject: "Wortschatz", body: "Lerne die Wörter von Lektion 3 (Familie).", due: day(1) },
      { id: "h2", course_id: c3, subject: "Reading", body: "Read page 12 and answer the questions.", due: day(3) },
    ],
    homework_done: [],
    timetable_slots: [
      { id: "t1", course_id: c1, day: 0, period: 1, label: "Deutsch A1", room: "Raum 2" },
      { id: "t2", course_id: c1, day: 2, period: 1, label: "Deutsch A1", room: "Raum 2" },
      { id: "t3", course_id: c1, day: 4, period: 1, label: "Deutsch A1", room: "Raum 2" },
      { id: "t4", course_id: c3, day: 5, period: 2, label: "English Kids", room: "Raum 1" },
    ],
    sick_notes: [],
    conversations: [{ id: STAFFROOM, kind: "staffroom", last_message_at: ago(1) }, { id: "cv1", kind: "direct", last_message_at: ago(5) }],
    conversation_members: [{ conversation_id: "cv1", user_id: "u-eltern", last_read_at: ago(6) }, { conversation_id: "cv1", user_id: "u-sara", last_read_at: ago(4) }],
    messages: [
      { id: "m1", conversation_id: STAFFROOM, sender_id: "u-hamza", body: "Wer hat morgen Aufsicht in der Pause?", created_at: ago(1.2) },
      { id: "m2", conversation_id: STAFFROOM, sender_id: "u-sara", body: "Ich übernehme das!", created_at: ago(1) },
      { id: "m3", conversation_id: "cv1", sender_id: "u-eltern", body: "Guten Tag, wie macht sich Adam im Kurs?", created_at: ago(6) },
      { id: "m4", conversation_id: "cv1", sender_id: "u-sara", body: "Sehr gut! Er ist motiviert und macht tolle Fortschritte.", created_at: ago(5) },
    ],
    lessons: [],
    progress: [{ user_id: "u-lina", xp: 140, streak: 4, last_day: day(0), lessons: {} }, { user_id: "u-adam", xp: 60, streak: 1, last_day: day(-1), lessons: {} }],
    student_fees: [{ student_id: "u-adam", monthly_fee: 400, currency: "MAD", note: null }, { student_id: "u-lina", monthly_fee: 350, currency: "MAD", note: "Geschwisterrabatt" }],
    payments: [
      { id: "pay1", student_id: "u-adam", amount: 400, paid_on: day(-35), period_start: month(-1), months: 1, method: "cash" },
      { id: "pay2", student_id: "u-adam", amount: 400, paid_on: day(-4), period_start: month(0), months: 1, method: "transfer" },
      { id: "pay3", student_id: "u-lina", amount: 350, paid_on: day(-62), period_start: month(-2), months: 1, method: "cash" },
    ],
    attendance: [{ course_id: c1, student_id: "u-adam", day: day(-2), status: "present" }, { course_id: c1, student_id: "u-adam", day: day(-4), status: "late" }, { course_id: c1, student_id: "u-lina", day: day(-2), status: "absent" }],
    results: [{ id: "r1", student_id: "u-adam", course_id: c1, title: "Test Lektion 1–3", score: "18/20", level: "A1", passed: true, day: day(-10), note: "Sehr gut!" }],
    xp_events: [{ user_id: "u-lina", xp: 45, created_at: ago(5) }, { user_id: "u-adam", xp: 20, created_at: ago(30) }],
  };
}
// Ausgedachte Mitspieler nur für die Demo-Bestenliste (keine echten Schüler)
const DEMO_BOARD = [
  ["Khadija Amrani", 270, false, "av:camel,ffc9d0,flower,none,scarf", true, 7, ["c-de-a1"]],
  ["Youssef Benali", 240, false, "av:lion,bfe0ff,cap,sun,none", true, 5, ["c-de-b1"], 2],
  ["Imane Tazi", 170, false, null, false, 4, ["c-fr-a2"]],
  ["Omar Idrissi", 160, false, "av:owl,c4f2d2,none,round,tie", false, 3, ["c-de-a1"], 1],
  ["Rania Saidi", 115, false, null, true, 2, ["c-de-b1"], 0, true],
  ["Hicham Alaoui", 70, false, "av:turtle,e4d4ff,beanie,none,none", false, 1, ["c-fr-a2"]],
  ["Nour Kids", 95, true, "av:dolphin,bfe0ff,phones,none,bow", true, 6, ["c-en-kids"]],
  ["Ayoub Kids", 80, true, "av:fennec,ffe08a,cap,star,none", false, 3, ["c-en-kids"], 1],
  ["Sami Kids", 30, true, "av:cat,ffd7b0,none,red,none", false, 2, ["c-en-kids"]],
].map(([display_name, xp, kid, avatar_url, insta_ok, streak, courses, up, priv], i) => ({ user_id: "demo-b" + i, display_name, xp, kid, avatar_url, insta_ok, streak, courses, up: up || 0, private: !!priv }));
let db;
function load() { try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; } if (!db || !db.users) db = seed(); db.student_fees = db.student_fees || []; db.payments = db.payments || []; db.attendance = db.attendance || []; db.results = db.results || []; }
function pnView(n, c) { const st = db.registry.find((x) => x.id === n.student_id); const au = db.users.find((u) => u.id === n.author_id); return { ...n, student_name: st?.name || "", course_name: c?.name || "", teacher_name: au?.display_name || c?.teacher_name || "" }; }
// Demo-Lohn für einen Monat: Stunden aus den Kurstagen, Anwesenheit aus den Demo-Listen (fehlende Tage werden einmal erfunden)
const WD = { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 0 };
function demoPay(m) {
  const m0 = (m || new Date().toISOString().slice(0, 7)).slice(0, 7); const [y, mo] = m0.split("-").map(Number);
  const last = new Date(y, mo, 0).getDate(); const td = new Date().toISOString().slice(0, 10);
  const lessons = []; db.courses.forEach((c) => { const wd = String(c.days || "").toLowerCase().split(/[^a-z]+/).map((w) => WD[w.slice(0, 3)]).filter((x) => x !== undefined);
    for (let d = 1; d <= last; d++) { const iso = `${m0}-${String(d).padStart(2, "0")}`; if (wd.includes(new Date(iso + "T12:00").getDay())) lessons.push({ course_id: c.id, teacher: c.teacher_name, day: iso, blocked: (db.blocks || []).some((b) => b.course_id === c.id && b.day === iso) }); } });
  db.reg_att ||= []; let added = false;
  lessons.filter((l) => l.day < td && !(l.course_id === "c-es-kids" && l.day >= day(-7))).forEach((l, i) => // Demo: Español Kids hat letzte Woche keine Anwesenheit (Bericht fehlt)
    db.registry.filter((s) => s.course_id === l.course_id).forEach((s, k) => {
    if (db.reg_att.some((a) => a.course_id === l.course_id && a.student_id === s.id && a.day === l.day)) return;
    if (!s.active && s.stopped_at && l.day > s.stopped_at) return;
    const r = (i * 7 + k * 3) % 10; db.reg_att.push({ course_id: l.course_id, student_id: s.id, day: l.day, status: !s.active && s.stopped_at && l.day > s.stopped_at ? "absent" : r < 7 ? "present" : r < 8 ? "late" : "absent" }); added = true; }));
  if (added) save();
  const students = db.registry.map((s) => ({ id: s.id, course_id: s.course_id, fee: s.monthly_fee, share: s.share || 40, share_from: s.share_from || null, prev_share: s.prev_share || 40, active: s.active !== false, stopped_at: s.stopped_at || null, signing_date: null, next_payday: s.next_payday,
    promo: (db.promo_red || []).filter((r) => r.student_id === s.id).map((r) => { const f = r.from || r.created_at.slice(0, 10); const t = new Date(f + "T12:00:00"); t.setMonth(t.getMonth() + 1); return { from: f, to: t.toISOString().slice(0, 10), discount: r.discount }; }) }));
  return payPreview({ lessons, students, att: db.reg_att, percentOf: (tn) => Number((db.teacher_shares || []).find((x) => x.teacher_name === tn)?.percent) || 40, perStudentOf: (tn) => { const v = (db.teacher_shares || []).find((x) => x.teacher_name === tn)?.per_student; return v == null ? null : Number(v); }, today: td });
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* Speichern nicht möglich */ } }
load();
let me = null;
try { const s = sessionStorage.getItem(KEY + "-me") || localStorage.getItem(KEY + "-me"); if (s) me = db.users.find((u) => u.id === s) || null; } catch (e) { /* ohne Speicher */ }
const wait = (v) => new Promise((r) => setTimeout(() => r(v), 120));
const isStaff = () => me && ["admin", "teacher"].includes(me.role);
const dtView = (a) => ({ day: a.day, scores: a.scores, level: a.level, level_teacher: a.level_teacher || null, check: !!a.check, errors: a.errors || [], text: a.text || "" });
const isAdmin = () => me && me.role === "admin";
const deny = () => { throw new Error("not allowed"); };
function reg() {
  if (db.registry) return;
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const cs = db.courses.map((c) => c.id);
  db.registry = [["Yassine El Idrissi", -12, "0612345678"], ["Salma Bennani", -5, "0661223344"], ["Omar Lahlou", -1, ""], ["Hiba Tazi", 0, "0677889900"], ["Karim Alaoui", 3, "0655443322"], ["Nour Chraibi", 6, "0699887766"], ["Ilyas Fassi", 20, "0611223344"]]
    .map(([name, n, phone], i) => ({ id: "r" + i, name, phone, course_id: cs[i % cs.length], monthly_fee: 300, next_payday: day(n), whatsapp_note: i === 0 ? "Erinnert " + day(-3).split("-").reverse().join(".") : null, last_payment: day(n - 30), active: true, level: i % 3 === 2 ? null : ["A1", "A1", null, "A2", "A0", null, "B1"][i], level_source: i === 4 ? "oral" : "test", profile_id: null, since: day(-[200, 150, 20, 120, 10, 95, 40][i]), level_at: i % 3 === 2 ? null : day(-[100, 95, 0, 30, 5, 0, 20][i]), passed_exam: i === 3, last_exam: i === 3 ? day(-20) : null, share: i === 3 ? 50 : 40, share_from: i === 3 ? day(-20) : null }));
  db.registry.push({ id: "r13", name: "Adam Beispiel", phone: "0661998877", parent_name: "Familie Beispiel", is_kid: true, course_id: "c-de-a1", monthly_fee: 300, next_payday: day(12), last_payment: day(-18), whatsapp_note: null, active: true, level: "A1", level_source: "test", level_at: day(-60), profile_id: "u-adam", since: day(-200) });
  db.registry.push({ id: "r12", name: "Lina Muster", phone: "0661998877", parent_name: "Familie Beispiel", is_kid: true, course_id: "c-de-b1", monthly_fee: 250, next_payday: day(3), last_payment: day(-27), whatsapp_note: null, active: true, level: "A1", level_source: "test", level_at: day(-40), profile_id: "u-lina", since: day(-60) });
  db.registry.push({ id: "r10", name: "Imane Ziani", phone: "0600998877", course_id: cs[0], monthly_fee: 300, next_payday: day(-8), last_payment: day(-38), whatsapp_note: null, active: false, level: "A1", level_source: "test", since: day(-70), stop_reason: "time", stop_note: "Arbeitet jetzt morgens", stopped_at: day(-6) }, { id: "r11", name: "Omar Kettani", phone: "0611002233", course_id: cs[1 % cs.length], monthly_fee: 300, next_payday: day(-12), last_payment: day(-42), whatsapp_note: null, active: false, level: "A2", level_source: "test", since: day(-50), stop_reason: "unhappy", stop_note: "Zu schnell im Unterricht", stopped_at: day(-3) });
  db.registry.push({ id: "r9", name: "Rania Benjelloun", phone: "0600112233", course_id: cs[0], monthly_fee: 300, next_payday: day(-60), last_payment: day(-90), whatsapp_note: null, active: false });
  // Mehr Demo-Schüler (erfunden): jede Situation einmal – ohne App, ohne Einstufungstest, Prüfung fällig, abgemeldet
  [["Aya Berrada", "c-fr-kids", 1, 1, 1, 0], ["Mehdi Kabbaj", "c-fr-kids", 1, 0, 1, 0], ["Sofia Lamrani", "c-fr-kids", 0, 1, 0, 0], ["Anas Tber", "c-fr-kids", 1, 1, 2, 0],
    ["Leila Hajji", "c-fr-a2", 1, 1, 1, 0], ["Reda Sqalli", "c-fr-a2", 0, 0, 0, 0], ["Ghita Mernissi", "c-fr-a2", 1, 1, 2, 0], ["Hamza Ouazzani", "c-fr-a2", 1, 1, 1, 1],
    ["Lucia Amrani", "c-es-ad", 1, 1, 1, 0], ["Badr Zniber", "c-es-ad", 0, 0, 0, 0], ["Nadia Filali", "c-es-ad", 1, 0, 1, 0], ["Ismail Raji", "c-es-ad", 1, 1, 2, 1],
    ["Rayan Kids", "c-es-kids", 0, 1, 0, 0], ["Malak Kids", "c-es-kids", 1, 1, 1, 0], ["Adam Kids", "c-es-kids", 0, 0, 0, 0],
    ["Zineb Alami", "c-de-a1", 1, 1, 2, 0], ["Tarik Bennis", "c-de-a1", 0, 1, 1, 0], ["Houda Rami", "c-de-b1", 1, 1, 1, 0], ["Youssef Naciri", "c-de-b1", 1, 0, 0, 1],
    ["Sami Kids", "c-en-kids", 1, 1, 1, 0], ["Nour Kids", "c-en-kids", 0, 1, 2, 0], ["Ayoub Kids", "c-en-kids", 1, 0, 0, 0]]
    .forEach(([name, course_id, app, level, exam, stopped], i) => {
      const kid = /kids/.test(course_id); const since = day(-[10, 25, 40, 70, 95, 130, 160][i % 7]);
      db.registry.push({ id: "d" + i, name, phone: "06" + String(10000000 + i * 1234567).slice(0, 8), is_kid: kid, parent_name: kid ? "Parent " + name.split(" ")[0] : null, course_id, monthly_fee: kid ? 200 : 300,
        next_payday: day([-3, 2, 5, 9, 14, 20, 26][i % 7]), last_payment: day([-33, -28, -25, -21, -16, -10, -4][i % 7]), whatsapp_note: null, active: !stopped,
        level: level ? ["A0", "A1", "A2"][i % 3] : null, level_source: level ? "test" : null, level_at: level ? (exam === 2 ? day(-100) : day(-20 - (i % 4) * 5)) : null, last_exam: exam === 1 && level ? day(-15) : null,
        profile_id: app ? "p-d" + i : null, since, ...(stopped ? { stopped_at: day(-4 - i % 5), stop_reason: ["price", "time", "unhappy"][i % 3], stop_note: "Demo" } : {}) });
    });
  db.registry_payments = [{ student_id: "r6", amount: 300, paid_on: day(0) }, { student_id: "r5", amount: 300, paid_on: day(0) }];
}
function myCourseIds() {
  if (!me) return [];
  const kids = db.parent_children.filter((p) => p.parent_id === me.id).map((p) => p.child_id);
  return [...new Set(db.course_members.filter((c) => c.user_id === me.id || kids.includes(c.user_id)).map((c) => c.course_id))];
}
const canSee = (c) => !c || isStaff() || myCourseIds().includes(c);
const canConv = (id) => { const c = db.conversations.find((x) => x.id === id); if (!c) return false; if (c.kind === "staffroom") return isStaff(); if (c.kind === "course") return canSee(c.course_id); return db.conversation_members.some((m) => m.conversation_id === id && m.user_id === me.id); };
const pub = (u) => ({ id: u.id, display_name: u.display_name, role: u.role, avatar_url: u.avatar_url || null });
const DEMO_IMG = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc6ea"/><stop offset=".55" stop-color="#c4e3f5"/><stop offset=".85" stop-color="#e9f4fb"/><stop offset="1" stop-color="#fbeedb"/></linearGradient><radialGradient id="g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe2a8"/><stop offset=".4" stop-color="#f6c278" stop-opacity=".85"/><stop offset="1" stop-color="#f6c278" stop-opacity="0"/></radialGradient><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6cc2dc"/><stop offset="1" stop-color="#2c8db4"/></linearGradient><linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e3be"/><stop offset="1" stop-color="#e2c48f"/></linearGradient></defs><rect width="1200" height="800" fill="url(#s)"/><circle cx="820" cy="250" r="200" fill="url(#g)" opacity=".7"/><circle cx="820" cy="250" r="48" fill="#fff4d6"/><path d="M0 525 C 200 490 380 505 560 515 C 760 528 980 505 1200 512 V 560 H 0 Z" fill="#dcc29a" opacity=".7"/><rect y="532" width="1200" height="268" fill="url(#w)"/><g fill="#ffffff" opacity=".55"><rect x="690" y="548" width="140" height="3" rx="1.5"/><rect x="660" y="570" width="200" height="3" rx="1.5"/><rect x="710" y="595" width="100" height="2" rx="1"/><rect x="640" y="625" width="240" height="2" rx="1"/></g><path d="M0 690 C 180 630 380 630 520 665 C 640 695 720 740 820 800 H 0 Z" fill="url(#d)"/><g transform="translate(250 200)"><path d="M0 50 C 40 -8 140 -12 190 38 C 150 22 50 22 0 50 Z" fill="#c8242b"/><path d="M5 50 L 150 380 M186 40 L 156 380" stroke="#1b2b45" stroke-opacity=".35" stroke-width="1.4"/><g transform="translate(150 376)" fill="#0b1830"><circle cx="7" cy="-17" r="5"/><path d="M2 -12 l10 0 l-2 15 l-7 0 z"/><rect x="-10" y="4" width="38" height="4" rx="2"/></g></g></svg>');

async function readFile(file) { return new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(file); }); }


// Eltern-Konto pro Telefonnummer (wie der Server): alle Kinder mit derselben Nummer in einem Konto
const normPhone = (x) => String(x || "").replace(/\D/g, "").slice(-9);
function demoParent(s) {
  const ph = normPhone(s.phone); if (ph.length !== 9) return null;
  let par = db.users.find((u) => u.role === "parent" && normPhone(u.phone) === ph); let created = false;
  if (!par) {
    const base = ("eltern." + (s.parent_name || s.name.split(" ")[0])).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "").slice(0, 20); let username = base, n = 2;
    while (db.users.some((x) => x.username === username)) username = base + n++;
    par = { id: uid(), username, password: "demo1234", display_name: s.parent_name || "Eltern " + s.name.split(" ")[0], role: "parent", lang: "ar", active: true, must_change_password: true, created_at: now(), phone: s.phone };
    db.users.push(par); created = true;
  }
  db.registry.filter((x) => x.active !== false && x.is_kid && x.profile_id && normPhone(x.phone) === ph).forEach((x) => { if (!db.parent_children.some((pc) => pc.parent_id === par.id && pc.child_id === x.profile_id)) db.parent_children.push({ parent_id: par.id, child_id: x.profile_id }); });
  let token = null; if (par.must_change_password) { token = uid() + uid() + uid(); db.invites = { ...(db.invites || {}), [token]: par.id }; }
  save(); return { username: par.username, created, token };
}

export const api = {
  demo: true,
  async session() { return wait(me); },
  async signIn(username, password) {
    const u = db.users.find((x) => x.username === String(username).trim().toLowerCase() && x.password === password);
    if (!u) throw new Error("Invalid login credentials");
    if (!u.active) throw new Error("locked");
    me = u; try { localStorage.setItem(KEY + "-me", u.id); } catch (e) { /* egal */ } return wait(u);
  },
  async signOut() { me = null; try { localStorage.removeItem(KEY + "-me"); sessionStorage.removeItem(KEY + "-me"); sessionStorage.removeItem(KEY + "-admin"); } catch (e) { /* egal */ } },
  async uploadAvatar(file) { me.avatar_url = await readFile(file); save(); return me.avatar_url; },
  async saveAvatarCode(code) { if (!/^av:[a-z]+,[0-9a-f]{6},[a-z]+,[a-z]+,[a-z]+$/.test(code)) throw new Error("bad avatar"); me.avatar_url = code; save(); },
  async removeAvatar() { me.avatar_url = null; save(); },
  async changePassword(pw, current) { if (current !== undefined && me.password && current !== me.password) throw new Error("wrong_password"); me.password = pw; me.must_change_password = false; save(); },
  async setLang(l) { if (me) { me.lang = l; save(); } },
  resetDemo() { db = seed(); save(); },
  // „Ansehen als“ (nur Demo, nur Besitzer): App so sehen wie eine Lehrkraft, ohne Passwort. Zurück mit viewBack().
  viewAsList() { const real = this.viewingAs() || me; if (!real?.is_owner) return []; return db.users.filter((u) => u.role === "teacher" && u.active).map((u) => ({ id: u.id, name: u.display_name })); },
  viewingAs() { try { const id = sessionStorage.getItem(KEY + "-admin"); return id ? db.users.find((u) => u.id === id) || null : null; } catch (e) { return null; } },
  viewAs(id) { const u = db.users.find((x) => x.id === id && x.role === "teacher"); if (!u || !me?.is_owner) deny(); u.consent_at ||= now(); save();
    sessionStorage.setItem(KEY + "-admin", me.id); sessionStorage.setItem(KEY + "-me", u.id); me = u; },
  viewBack() { const a = this.viewingAs(); if (!a) return; sessionStorage.removeItem(KEY + "-admin"); sessionStorage.setItem(KEY + "-me", a.id); me = a; },

  async courses() { return wait([...db.courses].sort((a, b) => a.name.localeCompare(b.name))); },
  async myCourseIds() { return wait(myCourseIds()); },
  async children() { return wait(db.parent_children.filter((p) => p.parent_id === me.id).map((p) => pub(db.users.find((u) => u.id === p.child_id)))); },
  async names(ids) { return wait(Object.fromEntries(db.users.filter((u) => ids.includes(u.id)).map((u) => [u.id, pub(u)]))); },

  async posts() {
    return wait(db.posts.filter((p) => canSee(p.course_id)).sort((a, b) => b.created_at.localeCompare(a.created_at)).map((p) => ({
      ...p, image_url: p.image_path === "demo" ? DEMO_IMG : p.image_path || null,
      likes: db.post_likes.filter((l) => l.post_id === p.id).length,
      liked: db.post_likes.some((l) => l.post_id === p.id && l.user_id === me.id),
      comments: db.post_comments.filter((c) => c.post_id === p.id),
      acked: db.post_acks.some((a) => a.post_id === p.id && a.user_id === me.id),
      ack_count: db.post_acks.filter((a) => a.post_id === p.id).length,
    })));
  },
  async createPost({ kind, course_id, title, body, needs_ack, file }) {
    if (!isStaff()) deny();
    const image_path = file ? await readFile(file) : null;
    db.posts.push({ id: uid(), author_id: me.id, kind, course_id: course_id || null, title, body, needs_ack: !!needs_ack, image_path, created_at: now() }); save();
  },
  async deletePost(p) { if (!isStaff()) deny(); db.posts = db.posts.filter((x) => x.id !== p.id); save(); },
  async toggleLike(id, on) { db.post_likes = db.post_likes.filter((l) => !(l.post_id === id && l.user_id === me.id)); if (on) db.post_likes.push({ post_id: id, user_id: me.id }); save(); },
  async addComment(post_id, body) { db.post_comments.push({ id: uid(), post_id, user_id: me.id, body, created_at: now() }); save(); },
  async deleteComment(id) { db.post_comments = db.post_comments.filter((c) => !(c.id === id && (c.user_id === me.id || isStaff()))); save(); },
  async ack(post_id) { db.post_acks.push({ post_id, user_id: me.id, acked_at: now() }); save(); },
  async ackList(post_id) { return wait(db.post_acks.filter((a) => a.post_id === post_id).map((a) => ({ ...a, display_name: db.users.find((u) => u.id === a.user_id)?.display_name }))); },

  async events() { return wait(db.events.filter((e) => canSee(e.course_id) && e.date >= day(0)).sort((a, b) => a.date.localeCompare(b.date))); },
  async addEvent(e) { if (!isStaff()) deny(); db.events.push({ id: uid(), ...e, course_id: e.course_id || null }); save(); },
  async deleteEvent(id) { if (!isStaff()) deny(); db.events = db.events.filter((e) => e.id !== id); save(); },
  async homework() { const since = day(-14); return wait(db.homework.filter((h) => canSee(h.course_id) && h.due >= since).sort((a, b) => a.due.localeCompare(b.due)).map((h) => { const subs = (db.subs || []).filter((x) => x.homework_id === h.id); return { ...h, done: db.homework_done.some((d) => d.homework_id === h.id && d.user_id === me.id), sub_count: isStaff() ? subs.length : undefined, my_sub: isStaff() ? null : subs.find((x) => x.user_id === me.id) || null }; })); },
  async submissions(hid) { return wait((db.subs || []).filter((x) => x.homework_id === hid)); },
  async submitHomework(hid, file) { const url = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(file); }); (db.subs ||= []).unshift({ id: uid(), homework_id: hid, user_id: me.id, url, created_at: now(), feedback: null, checked_at: null }); db.homework_done.push({ homework_id: hid, user_id: me.id }); try { save(); } catch (e) { /* Foto zu groß für Demo-Speicher */ } },
  async feedbackSubmission(id, feedback) { const x = (db.subs || []).find((y) => y.id === id); if (x) { x.feedback = feedback; x.checked_at = now(); save(); } },
  async addHomework(h) { if (!isStaff()) deny(); db.homework.push({ id: uid(), ...h }); save(); },
  async deleteHomework(id) { if (!isStaff()) deny(); db.homework = db.homework.filter((h) => h.id !== id); save(); },
  async setDone(id, on) { db.homework_done = db.homework_done.filter((d) => !(d.homework_id === id && d.user_id === me.id)); if (on) db.homework_done.push({ homework_id: id, user_id: me.id }); save(); },
  async timetable(course_id) { return wait(canSee(course_id) ? db.timetable_slots.filter((s) => s.course_id === course_id) : []); },
  async saveTimetable(course_id, slots) { if (!isStaff()) deny(); db.timetable_slots = db.timetable_slots.filter((s) => s.course_id !== course_id).concat(slots.map((s) => ({ id: uid(), ...s, course_id }))); save(); },
  async sickNotes() { return wait(db.sick_notes.filter((n) => isStaff() || n.sender_id === me.id).sort((a, b) => b.created_at.localeCompare(a.created_at))); },
  async sendSick(n) { db.sick_notes.push({ id: uid(), sender_id: me.id, seen: false, created_at: now(), ...n }); save(); },
  async markSickSeen(id) { const n = db.sick_notes.find((x) => x.id === id); if (n) n.seen = true; save(); },

  STAFFROOM,
  async conversations() {
    return wait(db.conversations.filter((c) => canConv(c.id)).map((c) => {
      const msgs = db.messages.filter((m) => m.conversation_id === c.id);
      const mine = db.conversation_members.find((m) => m.conversation_id === c.id && m.user_id === me.id);
      const read = mine ? mine.last_read_at : "1970";
      const last = msgs[msgs.length - 1];
      return { id: c.id, kind: c.kind, course_id: c.course_id || null, other_id: c.kind !== "direct" ? null : db.conversation_members.find((m) => m.conversation_id === c.id && m.user_id !== me.id)?.user_id || null, last_message_at: c.last_message_at, last_body: last ? last.body || last.attachment_name : "", unread: msgs.filter((m) => m.created_at > read && m.sender_id !== me.id).length };
    }).sort((a, b) => b.last_message_at.localeCompare(a.last_message_at)));
  },
  async messages(id) { if (!canConv(id)) deny(); return wait(db.messages.filter((m) => m.conversation_id === id).map((m) => ({ ...m, attachment_url: m.attachment_path || null }))); },
  async sendMessage(id, body, file) {
    if (!canConv(id)) deny();
    const m = { id: uid(), conversation_id: id, sender_id: me.id, body: body || null, created_at: now() };
    if (file) { m.attachment_path = await readFile(file); m.attachment_name = file.name; m.attachment_type = file.type; }
    db.messages.push(m); const c = db.conversations.find((x) => x.id === id); c.last_message_at = m.created_at; save();
    listeners.forEach((f) => f(m));
  },
  async recentMessages() { return wait(db.messages.filter((m) => canConv(m.conversation_id)).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 200)); },
  async startDirect(other) {
    const o = db.users.find((u) => u.id === other); if (!o) deny();
    if (!isStaff() && !["admin", "teacher"].includes(o.role)) deny();
    const ex = db.conversations.find((c) => c.kind === "direct" && db.conversation_members.some((m) => m.conversation_id === c.id && m.user_id === me.id) && db.conversation_members.some((m) => m.conversation_id === c.id && m.user_id === other));
    if (ex) return ex.id;
    const id = uid(); db.conversations.push({ id, kind: "direct", last_message_at: now() });
    db.conversation_members.push({ conversation_id: id, user_id: me.id, last_read_at: now() }, { conversation_id: id, user_id: other, last_read_at: "1970" }); save(); return id;
  },
  async contacts() { return wait(db.users.filter((u) => u.active && u.id !== me.id && (isStaff() || ["admin", "teacher"].includes(u.role))).map(pub)); },
  async markRead(id) {
    let m = db.conversation_members.find((x) => x.conversation_id === id && x.user_id === me.id);
    if (!m) { m = { conversation_id: id, user_id: me.id }; db.conversation_members.push(m); }
    m.last_read_at = now(); save();
  },
  subscribe(cb) { listeners.add(cb); return () => listeners.delete(cb); },

  async lessons() { return wait(db.lessons.filter((l) => canSee(l.course_id))); },
  async addLesson(l) { if (!isStaff()) deny(); db.lessons.unshift({ id: uid(), created_at: now(), ...l }); save(); },
  async deleteLesson(id) { if (!isStaff()) deny(); db.lessons = db.lessons.filter((l) => l.id !== id); save(); },
  async progress() {
    const p = db.progress.find((x) => x.user_id === me.id) || { xp: 0, streak: 0, last_day: null, lessons: {} };
    const ev = db.xp_events.filter((e) => e.user_id === me.id); const xpOn = (d) => ev.filter((e) => e.created_at.slice(0, 10) === d).reduce((a, e) => a + e.xp, 0);
    const mon = (new Date().getDay() + 6) % 7; const week = [0, 1, 2, 3, 4, 5, 6].map((i) => xpOn(day(i - mon)) > 0);
    return wait({ ...p, today_xp: xpOn(day(0)), week, kid: !!db.registry.find((r) => r.profile_id === me.id)?.is_kid, lb_private: me.lb_private ?? null, insta_ok: !!me.insta_ok });
  },
  async saveBoardPrefs(v) { if ("lb_private" in v) me.lb_private = !!v.lb_private; if ("insta_ok" in v) me.insta_ok = !!v.insta_ok; save(); },
  async addXp(xp, key, stars) {
    let p = db.progress.find((x) => x.user_id === me.id); if (!p) { p = { user_id: me.id, xp: 0, streak: 0, last_day: null, lessons: {} }; db.progress.push(p); }
    p.streak = p.last_day === day(0) ? p.streak || 1 : p.last_day === day(-1) ? p.streak + 1 : 1;
    p.last_day = day(0); p.xp += xp; p.lessons[key] = Math.max(p.lessons[key] || 0, stars);
    db.xp_events.push({ user_id: me.id, xp, created_at: now() }); save(); return { ...p };
  },
  async leaderboard() {
    const wk = new Date(); wk.setDate(wk.getDate() - ((wk.getDay() + 6) % 7)); wk.setHours(0, 0, 0, 0);
    const sums = {}; db.xp_events.filter((e) => new Date(e.created_at) >= wk).forEach((e) => (sums[e.user_id] = (sums[e.user_id] || 0) + e.xp));
    const real = Object.entries(sums).map(([user_id, xp]) => { const u = db.users.find((x) => x.id === user_id) || {}; const r = db.registry.find((x) => x.profile_id === user_id);
      return { user_id, xp, display_name: u.display_name, avatar_url: u.avatar_url || null, kid: !!r?.is_kid, courses: db.course_members.filter((c) => c.user_id === user_id).map((c) => c.course_id), private: !!u.lb_private, insta_ok: !!u.insta_ok, streak: db.progress.find((p) => p.user_id === user_id)?.streak || 0 }; });
    return wait([...real, ...DEMO_BOARD].sort((a, b) => b.xp - a.xp));
  },

  // ---------- Monat auf einen Blick + Lehrkraft des Monats (nur Besitzer) ----------
  _wd: (c) => String(c.days || "").toLowerCase().split(/[^a-z]+/).map((w) => WD[w.slice(0, 3)]).filter((x) => x !== undefined),
  async monthStats() {
    if (!me?.is_owner) deny(); reg(); demoPay();
    const m = day(0).slice(0, 7), m0 = m + "-01", td = day(0); const att = db.reg_att || []; const xp = db.xp_events || []; const calls = db.calls || [];
    const inM = (d) => d && d.slice(0, 7) === m;
    const active = db.registry.filter((s) => s.active !== false);
    const stopped = db.registry.filter((s) => s.active === false && inM(s.stopped_at));
    const reasons = {}; stopped.forEach((s) => { const k = s.stop_reason || "other"; reasons[k] = (reasons[k] || 0) + 1; });
    const appOf = (s) => !!s.profile_id; const busy = (s) => s.profile_id && xp.some((e) => e.user_id === s.profile_id && e.created_at.slice(0, 7) === m);
    // Stunden bis heute: gehalten = Kurstag ≤ heute und nicht gesperrt; eingetragen = mindestens ein Eintrag
    const lessons = (c) => { const out = []; const wd = this._wd(c); for (let d = new Date(m0 + "T12:00"); d.toISOString().slice(0, 10) <= td && d.toISOString().slice(0, 7) === m; d.setDate(d.getDate() + 1)) { const iso = d.toISOString().slice(0, 10); if (wd.includes(d.getDay()) && !(db.blocks || []).some((b) => b.course_id === c.id && b.day === iso)) out.push(iso); } return out; };
    const teachers = [...new Set(db.courses.filter((c) => c.active !== false && c.teacher_name).map((c) => c.teacher_name))];
    const rank = teachers.map((tn) => {
      const cs = db.courses.filter((c) => c.active !== false && c.teacher_name === tn); const ids = new Set(cs.map((c) => c.id));
      const st = active.filter((s) => ids.has(s.course_id)); const gone = stopped.filter((s) => ids.has(s.course_id));
      let held = 0, marked = 0; cs.forEach((c) => lessons(c).forEach((d) => { held++; if (att.some((a) => a.course_id === c.id && a.day === d)) marked++; }));
      const weeks = Math.max(1, Math.ceil(Number(td.slice(8, 10)) / 7));
      const notes = (db.pnotes || []).filter((n) => ids.has(n.course_id) && inM(n.day)).length;
      const withApp = st.filter(appOf).length, busyN = st.filter(busy).length;
      const myCalls = calls.filter((x) => ids.has(x.course_id) && inM(x.day) && x.happy);
      const happy = myCalls.length ? myCalls.reduce((a, x) => a + x.happy, 0) / myCalls.length : null;
      const part = { att: held ? marked / held : 0, notes: st.length ? Math.min(1, notes / (st.length * weeks / 2)) : 0, app: st.length ? withApp / st.length : 0,
        busy: withApp ? busyN / withApp : 0, stay: st.length + gone.length ? 1 - gone.length / (st.length + gone.length) : 1, calls: happy == null ? 0.5 : (happy - 1) / 4 };
      const W = { att: 25, notes: 20, app: 20, busy: 15, stay: 10, calls: 10 };
      const score = Math.round(Object.keys(W).reduce((a, k) => a + W[k] * part[k], 0));
      return { teacher: tn, score, part, facts: { held, marked, notes, students: st.length, with_app: withApp, busy: busyN, stopped: gone.length, calls: myCalls.length, happy: happy == null ? null : Math.round(happy * 10) / 10 } };
    }).sort((a, b) => b.score - a.score);
    const risk = calls.filter((x) => inM(x.day) && (x.stay === "no" || (x.happy && x.happy <= 2))).map((x) => ({ name: (db.registry.find((s) => s.id === x.student_id) || {}).name, why: x.why || x.note || "", stay: x.stay, happy: x.happy }));
    return wait({ month: m, new: db.registry.filter((s) => inM(s.since)).length, stopped: stopped.length, reasons, active: active.length,
      app: active.length ? Math.round(active.filter(appOf).length / active.length * 100) : 0,
      busy: active.filter(appOf).length ? Math.round(active.filter(busy).length / active.filter(appOf).length * 100) : 0,
      marked: rank.reduce((a, r) => a + r.facts.held, 0) ? Math.round(rank.reduce((a, r) => a + r.facts.marked, 0) / rank.reduce((a, r) => a + r.facts.held, 0) * 100) : 0,
      calls: calls.filter((x) => inM(x.day) && x.done).length, risk, rank, winner: (db.tom || {})[m] || null });
  },
  async announceWinner(tn, score, reasons) { if (!me?.is_owner) deny(); const m = day(0).slice(0, 7); db.tom ||= {}; if (db.tom[m]) return wait(db.tom[m]);
    db.tom[m] = { teacher: tn, score, reasons, at: now() }; (db.month_costs ||= []).push({ id: uid(), month: m + "-01", label: "🏆 " + tn, amount: 500, created_at: now() }); save(); return wait(db.tom[m]); },
  // ---------- Anrufe der Rezeption: 15 Tage nach Anmeldung, dann jeden Monat; 4 pro Tag ----------
  async callsToday() { if (!me?.can_registry && !me?.can_finance && me?.role !== "admin") deny(); reg(); const td = day(0); const calls = db.calls || [];
    const list = db.registry.filter((s) => s.active !== false).map((s) => { const mine = calls.filter((x) => x.student_id === s.id).sort((a, b) => b.day.localeCompare(a.day)); const last = mine.find((x) => x.done);
      const retry = mine[0] && !mine[0].done ? mine[0].retry : null;
      const due = retry || (last ? new Date(new Date(last.day + "T12:00").getTime() + 30 * 864e5).toISOString().slice(0, 10) : new Date(new Date((s.since || td) + "T12:00").getTime() + 15 * 864e5).toISOString().slice(0, 10));
      const c = db.courses.find((x) => x.id === s.course_id) || {};
      return { id: s.id, name: s.name, phone: s.phone, parent: s.parent_name || null, kid: !!s.is_kid, course: c.name, teacher: c.teacher_name, level: s.level, due, first: !last, last: last?.day || null, app: !!s.profile_id, done_today: mine.some((x) => x.day === td) };
    }).filter((x) => x.due <= td && !x.done_today).sort((a, b) => a.due.localeCompare(b.due));
    return wait({ list: list.slice(0, 4), waiting: Math.max(0, list.length - 4), done_today: calls.filter((x) => x.day === td && x.done).length }); },
  async callSave(sid, a) { if (!me?.can_registry && !me?.can_finance && me?.role !== "admin") deny(); const s = db.registry.find((x) => x.id === sid); if (!s) throw new Error("invalid");
    (db.calls ||= []).push({ id: uid(), student_id: sid, course_id: s.course_id, day: day(0), done: !a.skip, retry: a.skip ? day(1) : null, happy: a.happy || null, why: a.why || null, app: a.app || null, stay: a.stay || null, note: a.note || null, by: me.id }); save(); return wait(true); },

  // ---------- Meinung der Lehrkräfte (einmal pro Monat) ----------
  _opMonth: () => day(0).slice(0, 7) + "-01",
  async opinionMine() { if (me?.role !== "teacher") return wait(null); const m = this._opMonth(); return wait({ month: m, done: (db.opinions || []).some((o) => o.teacher_id === me.id && o.month === m) }); },
  async opinionSend(liked, disliked, change, idea) { if (me?.role !== "teacher") deny(); if ([liked, disliked, change, idea].some((x) => String(x || "").trim().length < 15)) throw new Error("too_short");
    const m = this._opMonth(); db.opinions = (db.opinions || []).filter((o) => !(o.teacher_id === me.id && o.month === m)); db.opinions.push({ teacher_id: me.id, month: m, liked, disliked, change, idea, at: now() }); save(); return wait(true); },
  async opinionResults() { if (!me?.is_owner) deny(); const m = this._opMonth(); const nm = (id) => db.users.find((u) => u.id === id)?.display_name || "?";
    return wait({ month: m, answers: (db.opinions || []).slice().sort((a, b) => b.month.localeCompare(a.month)).map((o) => ({ ...o, teacher: nm(o.teacher_id) })),
      missing: db.users.filter((u) => u.role === "teacher" && u.active !== false && !(db.opinions || []).some((o) => o.teacher_id === u.id && o.month === m)).map((u) => u.display_name) }); },

  // ---------- Anmeldung mit Flugzeugen (#anmeldung): alle aktiven Klassen ----------
  _reg() {
    if (!db.reg_init2) { db.reg_init2 = true; db.reg_seats = (db.reg_seats || []).filter((r) => !/^Demo /.test(r.name));
      // weitere Demo-Klassen (nur Demo), damit Morgen/Abend und Erwachsene/Kinder sichtbar sind
      [["c-en-a1n", "English A1 · Abend", "English", "A1", "mon wed", "18:30 - 20:00", "Mohamed"], ["c-en-a2m", "English A2 · Morgen", "English", "A2", "tue thu", "10:00 - 11:30", "Mohamed"], ["c-es-a0", "Español A0", "Español", "A0", "sat", "10:00 - 12:00", "Ahlam"]]
        .forEach(([id, name, language, level, days, time_range, teacher_name]) => { if (!db.courses.some((c) => c.id === id)) db.courses.push({ id, name, language, level, days, time_range, teacher_name, price: 250, active: true, reg_seats: 12 }); });
      save(); }
    db.reg_seats ||= [];
    db.reg_seats = db.reg_seats.filter((r) => r.paid || !r.until || r.until >= day(0));
    reg(); return db.courses.filter((c) => c.active !== false && (!c.reg_hide || c.reg_open));
  },
  _kid: (c) => /(kids|kid |enfant|child|أطفال)/i.test(c.name || "") || /kids/i.test(c.level || ""),
  // gleiche Regel wie reg_taken auf dem Server: Reservierungen auf ihren Nummern, Schüler:innen auf den kleinsten freien
  _taken(c) {
    const res = db.reg_seats.filter((r) => r.course_id === c.id).map((r) => r.n);
    const k = db.registry.filter((s) => s.course_id === c.id && s.active !== false).length;
    const m = Math.max(c.reg_seats || 20, k + res.length); const out = [...res]; let left = k;
    for (let n = 1; n <= m && left > 0; n++) if (!res.includes(n)) { out.push(n); left--; }
    return out.sort((a, b) => a - b);
  },
  async regPlanes() { return wait(this._reg().map((c) => { const tk = this._taken(c); return { id: c.id, name: c.name, language: c.language, level: c.level, days: c.days, time_range: c.time_range, price: c.price, kid: this._kid(c), seats: Math.max(c.reg_seats || 20, tk.length), taken: tk }; })); },
  async regBank() { return wait(db.reg_bank || null); },
  async regTake(courseId, n, name, phone) { const c = this._reg().find((x) => x.id === courseId); n = Number(n);
    if (!c) throw new Error("closed"); if (String(name || "").trim().length < 2 || String(phone || "").replace(/\D/g, "").length < 8 || !(n >= 1 && n <= Math.max(c.reg_seats || 20, this._taken(c).length))) throw new Error("invalid");
    const tk = this._taken(c); if (tk.includes(n)) throw new Error("seat_taken"); if (tk.length >= (c.reg_seats || 20)) throw new Error("seats_full");
    const lbl = Math.ceil(n / 4) + "ABCD"[(n - 1) % 4]; const until = day(5);
    db.reg_seats.push({ course_id: c.id, n, name: String(name).trim(), phone: String(phone).trim(), until, paid: false });
    (db.leads ||= []).unshift({ id: uid(), created_at: now(), name: String(name).trim(), phone: String(phone).trim(), course_lang: c.language, level: null, for_whom: this._kid(c) ? "kid" : "adult", pref_time: null, message: `✈️ Anmeldung ${c.name} · Platz ${lbl} · reserviert bis ${until.slice(8, 10)}.${until.slice(5, 7)}.`, source: "other", status: "new", trial_date: null, notes: null });
    save(); return wait({ seat: n, label: lbl, until, course: c.name }); },
  async regStaff() { if (!me?.can_registry && !me?.can_finance && me?.role !== "admin") deny(); this._reg(); const att = db.reg_att || []; const d30 = day(-30);
    return wait(db.courses.filter((c) => c.active !== false).map((c) => ({ id: c.id, name: c.name, language: c.language, level: c.level, days: c.days, time_range: c.time_range, teacher: c.teacher_name, kid: this._kid(c), hidden: !!c.reg_hide && !c.reg_open, seats: c.reg_seats || 20,
      students: db.registry.filter((s) => s.course_id === c.id && s.active !== false).sort((a, b) => a.name.localeCompare(b.name)).map((s) => { const a = att.filter((x) => x.student_id === s.id && x.course_id === c.id && x.day > d30);
        return { id: s.id, name: s.name, phone: s.phone, parent: s.parent_name || null, level: s.level, kid: !!s.is_kid, next_payday: s.next_payday, fee: s.monthly_fee, absent30: a.filter((x) => ["absent", "excused"].includes(x.status)).length, present30: a.filter((x) => ["present", "late"].includes(x.status)).length, last_day: att.filter((x) => x.student_id === s.id && ["present", "late"].includes(x.status)).map((x) => x.day).sort().pop() || null }; }),
      people: db.reg_seats.filter((r) => r.course_id === c.id).sort((a, b) => a.n - b.n).map((r) => ({ ...r, expired: !r.paid && r.until && r.until < day(0) })) })).sort((a, b) => String(a.teacher || "").localeCompare(String(b.teacher || "")) || a.name.localeCompare(b.name))); },
  async regSet(courseId, n, action, name, phone) { if (!me?.can_registry && !me?.can_finance && me?.role !== "admin") deny(); n = Number(n);
    const r = db.reg_seats.find((x) => x.course_id === courseId && x.n === n);
    if (action === "paid" && r) { r.paid = true; r.until = null; }
    else if (action === "unpaid" && r) { r.paid = false; r.until = day(5); }
    else if (action === "free") db.reg_seats = db.reg_seats.filter((x) => !(x.course_id === courseId && x.n === n));
    else if (action === "add") { if (String(name || "").trim().length < 2) throw new Error("invalid"); if (r) throw new Error("seat_taken"); db.reg_seats.push({ course_id: courseId, n, name: String(name).trim(), phone: String(phone || "").trim() || null, until: day(5), paid: false }); }
    save(); return wait(true); },
  async regSetBank(v) { if (!me?.can_finance) deny(); db.reg_bank = String(v || "").trim() || null; save(); return wait(true); },

  // Klasse heute: wer aus meinen Gruppen heute gelernt hat (live = in den letzten 15 Min.) und die letzten Erfolge
  async classFeed() {
    const mine = new Set(db.course_members.filter((c) => c.user_id === me.id).map((c) => c.course_id));
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const members = {}; const events = [];
    const add = (r, xp, at) => { const m = (members[r.user_id] ||= { user_id: r.user_id, display_name: r.display_name, avatar_url: r.avatar_url, private: !!r.private, today_xp: 0, last_at: null, streak: r.streak || 0 });
      m.today_xp += xp; if (!m.last_at || at > m.last_at) m.last_at = at; events.push({ user_id: r.user_id, display_name: r.display_name, avatar_url: r.avatar_url, private: !!r.private, xp, created_at: at, streak: r.streak || 0 }); };
    DEMO_BOARD.filter((r) => (r.courses || []).some((c) => mine.has(c))).forEach((r, i) => { const mins = [2, 9, 35, 80, 150][i % 5]; add(r, [20, 15, 30, 10, 25][i % 5], new Date(Date.now() - mins * 6e4).toISOString()); });
    db.xp_events.filter((e) => new Date(e.created_at) >= t0 && e.user_id !== me.id && db.course_members.some((c) => c.user_id === e.user_id && mine.has(c.course_id))).forEach((e) => {
      const u = db.users.find((x) => x.id === e.user_id) || {}; add({ user_id: e.user_id, display_name: u.display_name, avatar_url: u.avatar_url || null, private: !!u.lb_private, streak: db.progress.find((p) => p.user_id === e.user_id)?.streak || 0 }, e.xp, e.created_at); });
    return wait({ members: Object.values(members).sort((a, b) => (b.last_at || "").localeCompare(a.last_at || "")), events: events.sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5) });
  },

  // ---------- Datenschutz, Backup ----------
  async saveConsent(photo) { me.consent_at = now(); me.photo_consent = !!photo; save(); },
  async backup() { if (!me?.can_finance) deny(); const copy = JSON.parse(JSON.stringify(db)); copy.users.forEach((u) => delete u.password); return { created_at: now(), school: "Graz Language Center (Demo)", ...copy }; },

  // ---------- Anwesenheit & Ergebnisse ----------
  async attendanceFor(course_id, d) { if (!isStaff()) deny(); return wait(db.attendance.filter((a) => a.course_id === course_id && a.day === d)); },
  async saveAttendance(course_id, d, rows) {
    if (!isStaff()) deny();
    rows.forEach((r) => { db.attendance = db.attendance.filter((a) => !(a.course_id === course_id && a.day === d && a.student_id === r.student_id)); db.attendance.push({ course_id, day: d, student_id: r.student_id, status: r.status, marked_by: me.id }); }); save();
  },
  async myAttendance() { const kids = db.parent_children.filter((p) => p.parent_id === me.id).map((p) => p.child_id); return wait(db.attendance.filter((a) => isStaff() || a.student_id === me.id || kids.includes(a.student_id)).sort((a, b) => b.day.localeCompare(a.day))); },
  async results() { const kids = db.parent_children.filter((p) => p.parent_id === me.id).map((p) => p.child_id); return wait(db.results.filter((r) => isStaff() || r.student_id === me.id || kids.includes(r.student_id)).sort((a, b) => b.day.localeCompare(a.day))); },
  async addResult(r) { if (!isStaff()) deny(); db.results.push({ id: uid(), created_at: now(), created_by: me.id, ...r, course_id: r.course_id || null }); save(); },
  async deleteResult(id) { if (!isStaff()) deny(); db.results = db.results.filter((r) => r.id !== id); save(); },

  // ---------- Kurs-Chats ----------
  async courseChat(course_id) {
    if (!canSee(course_id)) deny();
    let c = db.conversations.find((x) => x.kind === "course" && x.course_id === course_id);
    if (!c) { c = { id: uid(), kind: "course", course_id, last_message_at: now() }; db.conversations.push(c); save(); }
    return c.id;
  },
  async deleteMessage(id) { const m = db.messages.find((x) => x.id === id); if (!m || (m.sender_id !== me.id && !isStaff())) deny(); db.messages = db.messages.filter((x) => x.id !== id); save(); },
  async pushSubscribe() { throw new Error("demo_no_push"); },
  async pushUnsubscribe() {},

  // ---------- Zahlungen (Demo-Kartei) ----------
  async payOverview() {
    if (!me?.can_finance && !me?.can_registry) deny(); reg();
    const soon = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    const m = new Date().toISOString().slice(0, 7);
    return wait({ students: db.registry.map((s) => ({ active: true, ...s })),
      grace: db.grace ?? 5, courses: db.courses.map((c, i) => ({ id: c.id, name: c.name, language: c.language, price: c.price ?? 300, teacher_name: c.teacher_name || ["Mohamed", "Fatima Ezzahra", "Ahlam", "Chaimaa"][i % 4], time_range: c.time_range || c.schedule, days: c.days, room: c.room, capacity: c.capacity ?? (i === 0 ? 3 : null) })), income: db.registry_payments.filter((p) => p.paid_on.slice(0, 7) === m).reduce((x, p) => x + p.amount, 0) });
  },
  async payOverdueCount() { if (!me?.can_finance) return 0; reg(); const td = new Date(Date.now() - (db.grace ?? 5) * 864e5).toISOString().slice(0, 10); return db.registry.filter((s) => s.next_payday < td).length; },
  async payRecord(id, amount, ins) {
    reg(); const s = db.registry.find((x) => x.id === id); const fee = Number(s.monthly_fee ?? 300); const today = new Date().toISOString().slice(0, 10);
    s._prev = { next_payday: s.next_payday ?? null, part_paid: Number(s.part_paid || 0), last_payment: s.last_payment ?? null, insurance: s.insurance ?? null, ins: Number(ins) || 0 };
    const credit = Number(s.part_paid || 0) + Number(amount); const m = fee > 0 ? Math.floor(credit / fee) : 1;
    if (m > 0) { const d = new Date((s.next_payday || today) + "T12:00:00"); d.setMonth(d.getMonth() + m); s.next_payday = d.toISOString().slice(0, 10); } else s.next_payday ||= today;
    s.part_paid = fee > 0 ? credit - m * fee : 0; s.last_payment = today;
    db.registry_payments.push({ id: uid(), student_id: id, amount: Number(amount), paid_on: today });
    if (Number(ins) > 0) { (db.extra_income ||= []).push({ id: uid(), created_at: now(), created_by: me.id, method: "cash", kind: "insurance", name: s.name, amount: Number(ins), student_id: id, paid_on: today }); s.insurance = String(ins); }
    save(); return wait({ ...s });
  },
  async leads() { reg(); db.leads ||= [{ id: "l1", created_at: new Date(Date.now() - 2 * 36e5).toISOString(), name: "Youssef Amrani", phone: "0661234567", course_lang: "Deutsch", level: "A1", for_whom: "adult", pref_time: "abends", message: "Ich möchte für die Arbeit Deutsch lernen. Wann beginnt der nächste Kurs?", source: "web", status: "new", trial_date: null, notes: null }, { id: "l2", created_at: new Date(Date.now() - 30 * 36e5).toISOString(), name: "Meryem Kabbaj", phone: "0677112233", course_lang: "English", level: "A2", for_whom: "kid", pref_time: "Sa", message: null, source: "phone", status: "trial", trial_date: new Date(Date.now() + 864e5).toISOString().slice(0, 10), notes: "Probestunde Samstag" }, { id: "l3", created_at: new Date(Date.now() - 20 * 6e4).toISOString(), name: "Sara Benali", phone: "0662445566", course_lang: "English", level: "A2", for_whom: "adult", pref_time: null, message: "Einstufungstest bei Fatima: A2", source: "web", status: "new", trial_date: null, notes: null, placement: { level: "A2", lang: "en", teacher: "Fatima", skills: { g: 75, v: 75, r: 100, l: 50 }, write: "I want to learn English because I work in a hotel in Dakhla." } }]; save(); return wait(db.leads.map((x) => ({ ...x }))); },
  async addLead(l) { reg(); const row = { id: uid(), created_at: now(), status: "new", trial_date: null, message: null, ...l }; (db.leads ||= []).unshift(row); save(); return wait({ ...row }); },
  async updateLead(id, patch) { const l = (db.leads || []).find((x) => x.id === id); if (l) { Object.assign(l, patch); save(); } },
  async deleteLead(id) { db.leads = (db.leads || []).filter((x) => x.id !== id); save(); },
  async newLeadCount() { return (db.leads || []).filter((x) => x.status === "new").length || 1; },
  async staffNames() { return wait(db.users.filter((u) => ["admin", "teacher", "reception"].includes(u.role)).map((u) => ({ id: u.id, display_name: u.display_name }))); },
  async cashDay(day) { reg(); db.cash_closings ||= []; return wait({ payments: [...db.registry_payments.filter((p) => p.paid_on === day).map((p, i) => ({ id: "p" + i, method: "cash", created_at: now(), created_by: me.id, ...p })), ...(db.extra_income || []).filter((x) => x.paid_on === day)], closings: db.cash_closings, status: demoCash(day) }); },
  async absenceReport(d) { reg(); const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(d + "T12:00").getDay()]; const att = (db.reg_att || []).filter((a) => a.day === d);
    const rows = att.filter((a) => ["absent", "excused", "late"].includes(a.status)).map((a) => { const s = db.registry.find((x) => x.id === a.student_id) || {}; const c = db.courses.find((x) => x.id === a.course_id) || {}; return { course_id: c.id, course: c.name, teacher: c.teacher_name, student_id: s.id, name: s.name, phone: s.phone, status: a.status, is_kid: s.is_kid ?? null, msg_lang: s.msg_lang || null, parent_name: s.parent_name || null }; });
    const less = db.courses.filter((c) => c.active !== false && String(c.days || c.schedule || "").includes(wd) && db.registry.some((s) => s.active && s.course_id === c.id));
    const bl = (db.blocks || []).filter((b) => b.day === d); const isBl = (c) => bl.some((b) => b.course_id === c.id);
    return wait({ day: d, rows, blocked: bl.map((b) => { const c = db.courses.find((x) => x.id === b.course_id) || {}; return { course: c.name, teacher: c.teacher_name, time: c.time_range || c.schedule, note: b.note }; }), unmarked: less.filter((c) => !isBl(c) && !att.some((a) => a.course_id === c.id)).map((c) => ({ course: c.name, teacher: c.teacher_name, time: c.time_range || c.schedule })), lessons: less.length, present: att.filter((a) => a.status === "present").length }); },
  async addCashMovement(x) { const r = { id: uid(), day: x.day, kind: x.kind, amount: x.amount, taken_by: x.who, reason: x.why || null, created_by: me.id, created_at: now(), voided_at: null }; (db.cash_movements ||= []).push(r); save(); return r; },
  async voidCashMovement(id) { const m = (db.cash_movements || []).find((x) => x.id === id); if (m) { m.voided_at = now(); save(); } },
  async recordCashCount(amount, why) { const r = { id: uid(), counted: amount, expected: demoBalance("9999-12-31"), note: why || null, created_by: me.id, created_at: now() }; (db.cash_counts ||= []).unshift(r); save(); return r; },
  async setCashOpening(amount, day) { db.cash_opening = { amount, day }; save(); },
  async saveClosing(c) { db.cash_closings = (db.cash_closings || []).filter((x) => !(x.day === c.day && x.user_id === me.id)).concat({ id: uid(), user_id: me.id, created_at: now(), confirmed_at: null, ...c }); save(); },
  async confirmClosing(id) { const x = (db.cash_closings || []).find((y) => y.id === id); if (x) { x.confirmed_at = now(); x.confirmed_by = me.id; save(); } },
  async lastPayment(student_id) { reg(); const p = [...db.registry_payments].reverse().find((x) => x.student_id === student_id); const s = db.registry.find((x) => x.id === student_id); return p ? { id: uid(), months: 1, method: "cash", ...p } : s?.last_payment ? { id: uid(), amount: s.monthly_fee, paid_on: s.last_payment, months: 1, method: "cash" } : null; },
  async examResults(ids) {
    const ago = (d) => new Date(Date.now() - d * 864e5).toISOString();
    return wait(ids.flatMap((id, i) => i % 3 === 2 ? [] : [{ user_id: id, lang: "de", level: "placement", score: 9 + i, total: 16, rec_level: ["A1", "A2", "B1"][i % 3], created_at: ago(i + 1) }, { user_id: id, lang: "de", level: "A1", score: 6 + (i % 3), total: 8, created_at: ago(i) }]));
  },
  async saveExam(r) { (db.exams ||= []).unshift({ ...r, created_at: now() }); save(); },
  async examHistory() { return wait(db.exams || []); },
  async monthlyStats(n) {
    reg(); const ms = []; const d = new Date(); d.setDate(15);
    for (let i = n - 1; i >= 0; i--) { const x = new Date(d); x.setMonth(d.getMonth() - i); ms.push({ month: x.toISOString().slice(0, 7), new_students: 8 + ((i * 7) % 11), deactivated: (i * 3) % 5, leads: 10 + ((i * 5) % 9), leads_enrolled: 4 + (i % 4), income: 14000 + ((i * 3700) % 20000), payments: 40 + i * 3 }); }
    return wait({ months: ms, active: db.registry.filter((s) => s.active !== false).length, groups: db.courses.map((c, i) => ({ id: c.id, name: c.name, room: c.room, capacity: c.capacity ?? [12, 15, null, 10][i % 4], active: db.registry.filter((s) => s.course_id === c.id && s.active !== false).length })) });
  },
  async setCapacity(id, capacity) { const c = db.courses.find((x) => x.id === id); if (c) { c.capacity = capacity; save(); } },
  async myPayments() { const d = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); return wait([{ name: me.display_name, course: db.courses[0]?.name, monthly_fee: 300, next_payday: d(12), last_payment: d(-18), active: true, payments: [{ paid_on: d(-18), amount: 300, months: 1 }, { paid_on: d(-48), amount: 300, months: 1 }] }]); },
  async lessonLog(cid) { const d = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10); db.lesson_log ||= db.courses.flatMap((c) => [{ id: uid(), course_id: c.id, day: d(2), topic: "Wiederholung: Perfekt mit „haben“ und „sein“", homework: "Arbeitsbuch S. 24, Übung 3", created_at: now() }, { id: uid(), course_id: c.id, day: d(4), topic: "Neue Wörter: Wohnung und Möbel", homework: null, created_at: now() }]); return wait(db.lesson_log.filter((x) => x.course_id === cid).sort((a, b) => b.day.localeCompare(a.day))); },
  async addLessonLog(r) { (db.lesson_log ||= []).unshift({ id: uid(), created_at: now(), ...r }); save(); },
  async deleteLessonLog(id) { db.lesson_log = (db.lesson_log || []).filter((x) => x.id !== id); save(); },
  async materials(cid) { db.materials ||= db.courses.map((c) => ({ id: uid(), course_id: c.id, title: "Vokabelliste Lektion 3 (PDF)", url: null, path: "demo.pdf", mime: "application/pdf", size_bytes: 184000, created_at: now(), href: "#" })); return wait(db.materials.filter((x) => x.course_id === cid)); },
  async addMaterial({ course_id, title, url, file }) { (db.materials ||= []).unshift({ id: uid(), course_id, title, url, path: file ? file.name : null, mime: file?.type || null, size_bytes: file?.size || null, created_at: now(), href: url || "#" }); save(); },
  async deleteMaterial(m) { db.materials = (db.materials || []).filter((x) => x.id !== m.id); save(); },
  async teacherDue() {
    reg(); const td = new Date().toISOString().slice(0, 10);
    return wait(db.registry.filter((s) => s.active !== false && s.next_payday <= td).map((s) => ({ id: s.id, name: s.name, course_name: db.courses.find((c) => c.id === s.course_id)?.name || "", next_payday: s.next_payday, days_over: Math.round((new Date(td) - new Date(s.next_payday)) / 864e5) })));
  },
  async paySetActive(id, active, stop) {
    reg(); const s = db.registry.find((x) => x.id === id); if (!s) return;
    if (!active && !stop?.reason) throw new Error("stop_reason_required");
    Object.assign(s, { active, stop_reason: active ? null : stop.reason, stop_note: active ? null : stop.note || null, stopped_at: active ? null : new Date().toISOString().slice(0, 10) }); save();
  },
  // Zahlen zu den eigenen Schüler:innen (ohne Geld). who = Name der Lehrkraft (nur Büro, "Ansicht wie Lehrkraft")
  // Büro: Halten der Schüler:innen pro Lehrkraft (Demo: Beispielzahlen wie im Entwurf)
  // Prüfung alle 3 Monate: wer ist fällig? Lehrkraft: nur eigene Gruppen.
  async examsDue() {
    reg(); const ids = me.can_finance || me.can_registry ? db.courses.map((c) => c.id) : this._mine();
    const days = (iso) => Math.floor((Date.now() - new Date(iso + "T12:00:00")) / 864e5);
    // kind "place": noch kein Niveau → Einstufungstest jetzt · kind "exam": 3 Monate nach dem letzten Test → Prüfung
    const base = (s) => s.last_exam || s.level_at;
    return wait(db.registry.filter((s) => s.active && ids.includes(s.course_id) && (!s.level || (base(s) && days(base(s)) >= 83)))
      .map((s) => { const c = db.courses.find((x) => x.id === s.course_id); return { id: s.id, is_kid: s.is_kid ?? null, msg_lang: s.msg_lang || null, parent_name: s.parent_name || null, has_app: !!s.profile_id, exam_open: !!(s.exam_open_until && s.exam_open_until > now()), course_id: s.course_id, phone: s.phone || null, kind: s.level ? "exam" : "place", name: s.name, course: c?.name || "", teacher: c?.teacher_name || "", level: s.level || null, level_source: s.level_source || null, months: s.level ? Math.floor(days(base(s)) / 30) : null, last_exam: s.last_exam || null }; }));
  },
  async saveLevelExam(n) {
    if (!me?.can_finance && !me?.can_registry) deny(); const s = db.registry.find((x) => x.id === n.student_id); if (!s) deny();
    const L = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"]; const before = s.level || null; const passed = !!before && L.indexOf(n.level_after) > L.indexOf(before);
    const row = { id: uid(), student_id: s.id, day: new Date().toISOString().slice(0, 10), level_before: before, level_after: n.level_after, passed, bonus: passed ? 10 : 5, note: n.note || null };
    const nx = new Date(); nx.setDate(1); nx.setMonth(nx.getMonth() + 1); const from = nx.toISOString().slice(0, 10);   // Bonus ab dem nächsten Monat
    (db.exams3 ||= []).push(row); Object.assign(s, { level: n.level_after, last_exam: row.day, prev_share: s.share || 40, share: 40 + row.bonus, share_from: from, passed_exam: s.passed_exam || passed }); save(); return wait({ ...row, share_from: from });
  },
  // Erste Einstufung für alle, die schon da sind (noch kein Niveau)
  // Test mit dem eigenen Konto: offene Tests für mich / meine Kinder
  // ---------- Einstufungstest Deutsch (Demo: Lösungen aus dtest-key-demo.js; echt: nur in der Datenbank) ----------
  async dtMine() {
    const a = (db.dtests ||= []).find((x) => x.user_id === me.id);
    if (!a) return wait({ done: false, answers: {}, text: "" });
    return wait(a.done ? { done: true, result: dtView(a) } : { done: false, answers: a.answers, text: a.text });
  },
  async dtSave(n) {
    let a = (db.dtests ||= []).find((x) => x.user_id === me.id); if (a?.done) deny();
    if (!a) db.dtests.push(a = { id: uid(), user_id: me.id, name: me.display_name, done: false });
    Object.assign(a, { answers: n.answers || {}, text: String(n.text || "").slice(0, 1500) }); save(); return wait(true);
  },
  async dtSubmit(n) {
    const K = await import("./dtest-key-demo.js");
    let a = (db.dtests ||= []).find((x) => x.user_id === me.id); if (a?.done) deny();
    if (!a) db.dtests.push(a = { id: uid(), user_id: me.id, name: me.display_name });
    const L = ["A1", "A2", "B1", "B2"]; const scores = { A1: 0, A2: 0, B1: 0, B2: 0 }; const errors = [];
    K.DT_KEY.forEach((ok, i) => { const p = (n.answers || {})[i + 1]; const lv = L[Math.floor(i / 10)]; if (p === ok) scores[lv]++; else errors.push({ id: i + 1, picked: p ?? -1, correct: ok, why: K.DT_WHY[i] }); });
    let level = "A0"; for (const l of L) { if (scores[l] >= 7) level = l; else break; }
    const check = L.some((l, i) => scores[l] < 7 && L.slice(i + 1).some((h) => scores[h] >= 7));
    Object.assign(a, { answers: n.answers || {}, text: String(n.text || "").slice(0, 1500), done: true, day: new Date().toISOString().slice(0, 10), scores, level, check, errors, level_teacher: null }); save();
    return wait(dtView(a));
  },
  async dtList() { if (!isStaff()) deny(); return wait((db.dtests || []).filter((x) => x.done).map((a) => ({ ...dtView(a), id: a.id, name: a.name })).sort((x, y) => (x.day < y.day ? 1 : -1))); },
  async dtSetLevel(id, level) { if (!isStaff()) deny(); const a = (db.dtests || []).find((x) => x.id === id); if (!a || !["A0", "A1", "A2", "B1", "B2"].includes(level)) deny(); a.level_teacher = level; save(); return wait(true); },
  async myPlacement() {
    const kids = db.parent_children.filter((p) => p.parent_id === me.id).map((p) => p.child_id);
    return wait(db.registry.filter((s) => s.active !== false && s.profile_id && (s.profile_id === me.id || kids.includes(s.profile_id)) && (!s.level || (s.exam_open_until && s.exam_open_until > now())))
      .map((s) => { const c = db.courses.find((x) => x.id === s.course_id); const l = (String(c?.language || "") + " " + String(c?.name || "")).toLowerCase(); return { student_id: s.id, name: s.name, course: c?.name || "", lang: /engl/.test(l) ? "en" : /fran|fren/.test(l) ? "fr" : /deut|germ/.test(l) ? "de" : /espa|span/.test(l) ? "es" : "en", kind: s.level ? "exam" : "place" }; }));
  },
  async submitMyLevel(n) {
    const kids = db.parent_children.filter((p) => p.parent_id === me.id).map((p) => p.child_id);
    const s = db.registry.find((x) => x.id === n.student_id && x.profile_id && (x.profile_id === me.id || kids.includes(x.profile_id))); if (!s) deny();
    const L = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"]; const lv = L.includes(n.level) ? n.level : "A0"; const today = new Date().toISOString().slice(0, 10);
    if (!s.level) { Object.assign(s, { level: lv, level_source: "test", level_at: today, test_skills: n.skills }); save(); return wait({ level: lv, kind: "place" }); }
    if (!(s.exam_open_until > now())) deny();
    const passed = L.indexOf(lv) > L.indexOf(s.level); const nx = new Date(); nx.setDate(1); nx.setMonth(nx.getMonth() + 1);
    (db.exams3 ||= []).push({ id: uid(), student_id: s.id, day: today, level_before: s.level, level_after: lv, passed, bonus: passed ? 10 : 5 });
    Object.assign(s, { level: lv, level_at: today, last_exam: today, prev_share: s.share || 40, share: passed ? 50 : 45, share_from: nx.toISOString().slice(0, 10), exam_open_until: null, passed_exam: s.passed_exam || passed }); save();
    return wait({ level: lv, kind: "exam", passed });
  },
  // Rezeption gibt den 3-Monats-Test in der Schule frei (3 Stunden)
  async openExam(id) { if (!me?.can_finance && !me?.can_registry) deny(); const s = db.registry.find((x) => x.id === id); if (s) { s.exam_open_until = new Date(Date.now() + 3 * 36e5).toISOString(); save(); } return wait({ ok: true }); },
  async savePlacementLevel(n) {
    if (!me?.can_finance && !me?.can_registry) deny(); const s = db.registry.find((x) => x.id === n.student_id); if (!s) deny();
    if (!["A0", "A1", "A2", "B1", "B2", "C1", "C2"].includes(n.level)) throw new Error("level required");
    Object.assign(s, { level: n.level, level_source: n.level_source || "test", level_at: new Date().toISOString().slice(0, 10) }); save(); return wait({ ok: true });
  },
  async teacherLoyalty() {
    if (!me?.can_finance) deny(); const d = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
    const lost = (names, reasons) => names.map((name, i) => ({ name, course: "", day: d(5 + i * 9), reason: reasons[i % reasons.length], note: null }));
    return wait([
      { teacher: "Mohamed", lang: "en", active: 42, long3: 18, passed: 5, notes_week: 5, stopped: lost(["Aya B.", "Hicham B."], ["moved", "time"]) },
      { teacher: "Fatima", lang: "en", active: 32, long3: 12, passed: 2, notes_week: 30, stopped: lost(["Yassine", "Imane", "Omar", "Sara", "Hiba", "Karim", "Nada"], ["unhappy", "time", "price", "unhappy", "school", "other", "moved"]) },
      { teacher: "Ahlam", lang: "fr", active: 54, long3: 21, passed: 6, notes_week: 54, stopped: lost(["Rida L.", "Nour A.", "Omar O.", "Saida L."], ["price", "time", "moved", "school"]) },
      { teacher: "Asmaa", lang: "fr", active: 54, long3: 25, passed: 4, notes_week: 12, stopped: lost(["Hafsa E.", "Jinan H.", "Ikram A.", "Mehdi B.", "Sahar A.", "Salma B."], ["time", "unhappy", "price", "other", "school", "moved"]) },
      { teacher: "Chaimaa", lang: "de", active: 27, long3: 9, passed: 3, notes_week: 27, stopped: lost(["Walid S."], ["moved"]) },
    ]);
  },
  async studentStats(who) {
    reg(); const ids = who ? db.courses.filter((c) => c.teacher_name === who).map((c) => c.id) : (me.can_finance && !who ? db.courses.map((c) => c.id) : this._mine());
    const td = new Date(); const ago = (n) => { const d = new Date(td); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
    const mine = db.registry.filter((s) => ids.includes(s.course_id));
    const act = mine.filter((s) => s.active); const stopped = mine.filter((s) => !s.active && s.stopped_at && s.stopped_at >= ago(30));
    const fin = !!me.can_finance;
    return wait({ active: act.length, stopped: stopped.map((s) => ({ name: s.name, course: db.courses.find((c) => c.id === s.course_id)?.name || "", day: s.stopped_at, reason: !fin && s.stop_reason === "unhappy" ? "other" : s.stop_reason })),
      new30: act.filter((s) => s.since && s.since >= ago(30)).length, long3: act.filter((s) => s.since && s.since <= ago(90)).length, passed: act.filter((s) => s.passed_exam).length });
  },
  async payAddStudent(n) {
    reg();
    const row = { id: uid(), name: n.name, phone: n.phone, course_id: n.course_id, monthly_fee: n.monthly_fee, next_payday: n.start, last_payment: null, whatsapp_note: null, active: true, insurance: n.insurance || null, notes: n.notes || null, part_paid: 0, level: n.level || null, level_source: n.level ? n.level_source || "test" : null, level_at: n.level ? new Date().toISOString().slice(0, 10) : null };
    if (n.paid && n.monthly_fee) { const d = new Date(n.start + "T12:00:00"); d.setMonth(d.getMonth() + 1); row.next_payday = d.toISOString().slice(0, 10); row.last_payment = n.start; db.registry_payments.push({ student_id: row.id, amount: n.monthly_fee, paid_on: n.start }); }
    db.registry.push(row); save(); return wait({ ...row });
  },
  async paySetDate(id, date) { reg(); const s = db.registry.find((x) => x.id === id); if (s) { s.next_payday = date; save(); } },
  async payDetails(id, patch) { reg(); const s = db.registry.find((x) => x.id === id); if (s) { Object.assign(s, patch); save(); } },
  async addExtra(x) { (db.extra_income ||= []).push({ id: uid(), created_at: now(), created_by: me.id, method: "cash", ...x }); save(); },
  async deleteExtra(id) { db.extra_income = (db.extra_income || []).filter((x) => x.id !== id); save(); },
  async payUndo(id) { reg(); const s = db.registry.find((x) => x.id === id); const i = db.registry_payments.map((p) => p.student_id).lastIndexOf(id); if (i >= 0) { const gone = db.registry_payments.splice(i, 1)[0]; db.promo_red = (db.promo_red || []).filter((r) => r.payment_id !== gone.id); } const { ins, ...prev } = s._prev || {}; if (ins) { const k = (db.extra_income || []).map((x) => x.student_id).lastIndexOf(id); if (k >= 0) db.extra_income.splice(k, 1); } Object.assign(s, prev); delete s._prev; save(); return wait({ ...s }); },
  async roster(cid) { reg(); const td = new Date().toISOString().slice(0, 10); return wait(db.registry.filter((s) => s.course_id === cid && s.active).map((s) => ({ id: s.id, name: s.name, next_payday: s.next_payday, unpaid: !s.next_payday || s.next_payday <= td, level: s.level || null, level_source: s.level_source || null, level_at: s.level_at || null, test_skills: s.test_skills || null }))); },
  async lessonBlock(course_id, day) { return wait((db.blocks || []).find((b) => b.course_id === course_id && b.day === day) || null); },
  async setLessonBlock(course_id, day, blocked, why) { if (!me.can_finance) deny(); db.blocks = (db.blocks || []).filter((b) => !(b.course_id === course_id && b.day === day)); if (blocked) { db.blocks.push({ course_id, day, note: why || null }); db.reg_att = (db.reg_att || []).filter((a) => !(a.course_id === course_id && a.day === day)); } save(); return 0; },
  // Fortschritt: Wochen-Notiz und Monatsbericht pro Schüler:in (Schul-Tabelle)
  async progressNotes(cid) { const c = db.courses.find((x) => x.id === cid); return wait((db.pnotes || []).filter((n) => n.course_id === cid).map((n) => pnView(n, c)).sort((a, b) => b.day.localeCompare(a.day))); },
  async saveProgressNote(n) {
    if (!isStaff()) deny(); db.pnotes ||= [];
    const old = db.pnotes.find((x) => x.student_id === n.student_id && x.kind === n.kind && x.day === n.day);
    const row = { ...(old || { id: uid() }), ...n, author_id: me.id, created_at: now() };
    db.pnotes = db.pnotes.filter((x) => x.id !== row.id).concat(row); save();
    return wait(pnView(row, db.courses.find((x) => x.id === n.course_id)));
  },
  async myProgressNotes() {
    const kids = db.parent_children.filter((p) => p.parent_id === me.id).map((p) => p.child_id);
    const mine = db.registry.filter((s) => s.profile_id && (s.profile_id === me.id || kids.includes(s.profile_id))).map((s) => s.id);
    return wait((db.pnotes || []).filter((n) => mine.includes(n.student_id)).map((n) => pnView(n, db.courses.find((x) => x.id === n.course_id))).sort((a, b) => b.day.localeCompare(a.day)));
  },
  async regAttendance(course_id, day) { return wait((db.reg_att || []).filter((a) => a.course_id === course_id && a.day === day)); },
  async setRegAttendance(course_id, day, rows) { if (!me.can_finance && (db.blocks || []).some((b) => b.course_id === course_id && b.day === day)) throw new Error("day locked"); db.reg_att = (db.reg_att || []).filter((a) => !(a.course_id === course_id && a.day === day && rows.some((r) => r.student_id === a.student_id))).concat(rows.map((r) => ({ course_id, day, ...r }))); save(); },
  // Lohn: gleiche Regeln wie die Datenbank (pay-rules.js), alte Regel zum Vergleich daneben
  async myPayPreview() { return this.teacherPayPreview(null); },
  async payByAttendance(m) {
    if (!me?.can_finance) deny(); const rows = demoPay(m);
    const by = {}; rows.forEach((r) => { const x = (by[r.teacher] ||= { teacher_name: r.teacher, earned: 0, waiting: 0, forecast: 0, old: 0, unmarked: 0, fixed: null }); x.earned += r.earned; x.waiting += r.waiting; x.old += r.old; x.forecast += r.earned + r.waiting; });
    return wait(Object.values(by).map((x) => ({ ...x, earned: Math.round(x.earned), waiting: Math.round(x.waiting), forecast: Math.round(x.forecast), old: Math.round(x.old) })));
  },
  // Nachweis (PDF) für eine Lehrkraft: pro Gruppe und Schüler:in
  async payDetail(m, who) {
    if (!me?.can_finance) deny(); const rows = demoPay(m).filter((r) => r.teacher === who); const out = [];
    rows.forEach((r) => { const c = db.courses.find((x) => x.id === r.course_id) || {}; Object.values(r.students || {}).forEach((d) => { const s = db.registry.find((x) => x.id === d.student_id) || {};
      out.push({ course_id: r.course_id, course_name: c.name || "", days: c.days || "", planned: r.planned, student_name: s.name || "?", fee: d.fee, discount: d.discount, rate: Math.round(d.rate * 100) / 100, came: d.came, absent: d.absent, auto: d.auto, unmarked: d.unmarked, earned: Math.round(d.earned * 100) / 100, waiting: Math.round(d.waiting * 100) / 100 }); }); });
    return wait(out.sort((a, b) => a.course_name.localeCompare(b.course_name) || a.student_name.localeCompare(b.student_name)));
  },
  async teacherPayPreview(who) {
    if (!me?.can_finance) deny();
    return wait(demoPay().filter((r) => !who || r.teacher === who).map((r) => ({ course_name: db.courses.find((c) => c.id === r.course_id)?.name || "", planned: r.planned, earned: Math.round(r.earned), waiting: Math.round(r.waiting), forecast: Math.round(r.earned + r.waiting), old: Math.round(r.old), unmarked: 0, fixed: null })));
  },
  async updateMyProfile(n) { if (me.role !== "teacher") me.display_name = n.name; me.phone = n.phone || null; me.contact_email = n.email || null; save(); },
  async saveNotifyPrefs(prefs) { me.notify_prefs = prefs; save(); },
  async requestPrivacy() {},
  async myDataExport() { return wait({ exported_at: now(), profile: { name: me.display_name, username: me.username, role: me.role } }); },
  async payNote(id, note) { reg(); const s = db.registry.find((x) => x.id === id); if (s) { s.whatsapp_note = note; save(); } },
  async setGraceDays(n) { if (!me?.can_finance) deny(); reg(); db.grace = n; save(); },
  async payReport() {
    if (!me?.can_finance) deny(); reg();
    const m = new Date().toISOString().slice(0, 7); const prev = (() => { const d = new Date(); d.setDate(15); d.setMonth(d.getMonth() - 1); return d.toISOString().slice(0, 7); })();
    db.month_costs ||= [["Rent", 2500], ["Rezeption", 2000], ["WiFi", 150]].flatMap(([label, amount], i) => [{ id: "mc" + i, month: m + "-01", label, amount, created_at: now() }, { id: "mp" + i, month: prev + "-01", label, amount, created_at: now() }]);
    db.teacher_shares ||= [];
    const teach = ["Mohamed", "Fatima Ezzahra", "Ahlam", "Chaimaa"];
    return wait({ extras: db.extra_income || [], history: [{ month: "2026-09-01", income: 19600, teachers: [{ t: "Mohamed", a: 1240 }, { t: "Fatima", a: 1200 }, { t: "Ahlam", a: 1320 }] }],
      costs: db.month_costs, shares: db.teacher_shares,
      courses: db.courses.map((c, i) => ({ id: c.id, name: c.name, teacher_name: teach[i % teach.length] })),
      payments: [...db.registry_payments.map((p) => { const st = db.registry.find((s) => s.id === p.student_id); return { amount: p.amount, paid_on: p.paid_on, course_id: st?.course_id, student_id: p.student_id, signing_date: st?.signing_date || null }; }),
        ...db.courses.flatMap((c, i) => Array.from({ length: 6 + i * 2 }, (_, k) => ({ amount: c.id === db.courses[1].id ? 500 : 250, paid_on: (k % 2 ? prev : m) + "-0" + (1 + (k % 8)), course_id: c.id })))] });
  },
  async setTeacherShare(name, percent, fixed, per) { reg(); db.teacher_shares = (db.teacher_shares || []).filter((s) => s.teacher_name !== name).concat({ teacher_name: name, percent, fixed_amount: fixed, per_student: per ?? null }); save(); },
  async addMonthCost(month, label, amount) { db.month_costs.push({ id: uid(), month, label, amount, created_at: now() }); save(); },
  async deleteMonthCost(id) { db.month_costs = db.month_costs.filter((c) => c.id !== id); save(); },
  async copyMonthCosts(from, to) { db.month_costs.push(...db.month_costs.filter((c) => c.month === from).map((c) => ({ ...c, id: uid(), month: to }))); save(); },
  async importCourseStudents(course_id) {
    // wie der Server: Konto anlegen (falls keins), mit der Schul-Tabelle verknüpfen, Einladungslink erzeugen. Demo-Passwort: demo1234
    reg(); return wait(db.registry.filter((s) => s.course_id === course_id && s.active !== false).map((s) => {
      let u = s.profile_id && db.users.find((x) => x.id === s.profile_id);
      if (u && !u.must_change_password && u.id !== "u-adam" ) return { name: s.name, phone: s.phone, username: u.username, active: true, parent: s.is_kid ? demoParent(s) : null };
      let created = false;
      if (!u) { const base = s.name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "").slice(0, 20) || "schueler"; let username = base, n = 2; while (db.users.some((x) => x.username === username)) username = base + n++;
        u = { id: uid(), username, password: "demo1234", display_name: s.name, role: "student", lang: "ar", active: true, must_change_password: true, created_at: now() }; db.users.push(u); s.profile_id = u.id; db.course_members.push({ course_id, user_id: u.id }); created = true; }
      const tk = uid() + uid() + uid(); db.invites = { ...(db.invites || {}), [tk]: u.id }; save();
      return { name: s.name, phone: s.phone, username: u.username, created, token: tk, parent: s.is_kid ? demoParent(s) : null };
    }));
  },
  async adminInvite(id) { if (me?.role !== "admin") deny(); const t = uid() + uid() + uid(); db.invites = { ...(db.invites || {}), [t]: id }; save(); return t; },
  async adminImportTeachers() {
    if (me?.role !== "admin") deny();
    return wait(db.users.filter((u) => u.role === "teacher").map((u) => { const t = uid() + uid() + uid(); db.invites = { ...(db.invites || {}), [t]: u.id }; save(); return { id: u.id, name: u.display_name, username: u.username, created: false, courses: db.course_members.filter((m) => m.user_id === u.id).length, token: t }; }));
  },
  async redeemInvite(token, password) {
    const id = db.invites?.[token]; if (!id) throw new Error("invite_invalid");
    const u = db.users.find((x) => x.id === id); u.password = password; u.must_change_password = false; delete db.invites[token]; save();
    return this.signIn(u.username, password);
  },
  async setAccessLevel(id, level) { if (!me?.is_owner) deny(); const u = db.users.find((x) => x.id === id); if (u && !u.is_owner) { u.can_finance = level === "all"; u.can_registry = level !== "none"; save(); } },
  async auditLog() {
    if (!me?.can_finance) deny(); reg();
    const ago = (h) => new Date(Date.now() - h * 36e5).toISOString();
    return wait([
      { id: 3, at: ago(1), user_name: "Fatima (Rezeption)", tbl: "registry_payments", action: "insert", label: "Salma Bennani", changes: { amount: 300, paid_on: ago(1).slice(0, 10), months: 1, method: "cash" } },
      { id: 2, at: ago(1), user_name: "Fatima (Rezeption)", tbl: "registry_students", action: "update", label: "Salma Bennani", changes: { next_payday: [ago(120).slice(0, 10), ago(-600).slice(0, 10)], last_payment: [ago(800).slice(0, 10), ago(1).slice(0, 10)] } },
      { id: 1, at: ago(30), user_name: "Abdou Tahbaryt", tbl: "registry_students", action: "update", label: "Omar Lahlou", changes: { phone: [null, "0612000000"] } },
    ]);
  },
  async financeAccess() { if (!me?.is_owner) deny(); return wait(db.users.filter((u) => ["admin", "teacher"].includes(u.role)).map((u) => ({ id: u.id, display_name: u.display_name, username: u.username, role: u.role, can_finance: !!u.can_finance, is_owner: !!u.is_owner, avatar_url: null }))); },
  async setFinanceAccess(id, allow) { if (!me?.is_owner) deny(); const u = db.users.find((x) => x.id === id); if (u && !u.is_owner) { u.can_finance = allow; save(); } },

  // ---------- Finanzen (nur Besitzer) ----------
  async financeData() {
    if (!me?.can_finance) deny();
    return wait({
      students: db.users.filter((u) => u.role === "student").map((u) => ({ id: u.id, display_name: u.display_name, username: u.username, active: u.active, course_ids: db.course_members.filter((m) => m.user_id === u.id).map((m) => m.course_id) })),
      parent_links: db.parent_children, fees: db.student_fees, payments: [...db.payments].sort((a, b) => b.paid_on.localeCompare(a.paid_on)),
    });
  },
  async saveFee(student_id, f) { if (!me?.can_finance) deny(); db.student_fees = db.student_fees.filter((x) => x.student_id !== student_id).concat({ student_id, monthly_fee: Number(f.monthly_fee) || 0, currency: "MAD", note: f.note || null }); save(); },
  async addPayment(p) { if (!me?.can_finance) deny(); db.payments.push({ id: uid(), created_at: now(), ...p }); save(); },
  async deletePayment(id) { if (!me?.can_finance) deny(); db.payments = db.payments.filter((x) => x.id !== id); save(); },
  async userLangs(ids) { return wait(Object.fromEntries(db.users.filter((u) => ids.includes(u.id)).map((u) => [u.id, u.lang]))); },

  // ---------- Lehrer-Bereich ----------
  _mine() { return isAdmin() ? db.courses.map((c) => c.id) : db.course_members.filter((c) => c.user_id === me.id).map((c) => c.course_id); },
  _student(id) { return db.users.find((u) => u.id === id && u.role === "student"); },
  async teacherOverview() {
    if (!isStaff()) deny(); const mine = this._mine();
    return wait({
      courses: db.courses.filter((c) => mine.includes(c.id)).sort((a, b) => a.name.localeCompare(b.name)).map((c) => ({ ...c, member_ids: db.course_members.filter((m) => m.course_id === c.id).map((m) => m.user_id) })),
      students: db.users.filter((u) => u.role === "student").map((u) => ({ id: u.id, display_name: u.display_name, username: u.username, active: u.active, must_change_password: u.must_change_password, photo_consent: !!u.photo_consent })),
    });
  },
  async teacherCreateStudent(p) {
    if (!isStaff() || !this._mine().includes(p.course_id)) deny();
    const username = String(p.username || "").trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw new Error("bad_username");
    if (String(p.password || "").length < 8) throw new Error("weak_password");
    if (db.users.some((x) => x.username === username)) throw new Error("username_taken");
    const id = uid(); db.users.push({ id, username, password: p.password, display_name: p.display_name, role: "student", lang: "ar", active: true, must_change_password: true, created_at: now() });
    db.course_members.push({ course_id: p.course_id, user_id: id }); save(); return { id };
  },
  async teacherAddStudent(course_id, student_id) {
    if (!isStaff() || !this._mine().includes(course_id) || !this._student(student_id)) deny();
    if (!db.course_members.some((m) => m.course_id === course_id && m.user_id === student_id)) db.course_members.push({ course_id, user_id: student_id }); save();
  },
  async teacherRemoveStudent(course_id, student_id) {
    if (!isStaff() || !this._mine().includes(course_id) || !this._student(student_id)) deny();
    db.course_members = db.course_members.filter((m) => !(m.course_id === course_id && m.user_id === student_id)); save();
  },
  async teacherResetPassword(student_id, pw) {
    const s = this._student(student_id); if (!isStaff() || !s) deny();
    if (!isAdmin() && !db.course_members.some((m) => m.user_id === student_id && this._mine().includes(m.course_id))) deny();
    if (pw.length < 8) throw new Error("weak_password"); s.password = pw; s.must_change_password = true; save();
  },

  async adminUsers() { if (!isAdmin()) deny(); return wait(db.users.map((u) => ({ ...u, password: undefined, course_ids: db.course_members.filter((c) => c.user_id === u.id).map((c) => c.course_id), child_ids: db.parent_children.filter((p) => p.parent_id === u.id).map((p) => p.child_id) }))); },
  async adminCreate(u) {
    if (!isAdmin()) deny();
    const username = String(u.username || "").trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw new Error("bad_username");
    if (String(u.password || "").length < 8) throw new Error("weak_password");
    if (db.users.some((x) => x.username === username)) throw new Error("username_taken");
    const id = uid(); db.users.push({ id, username, password: u.password, display_name: u.display_name, role: u.role, lang: "ar", active: true, must_change_password: true, created_at: now() });
    this._links(id, u.course_ids, u.child_ids); save(); return { id };
  },
  _links(id, courses, kids) {
    if (Array.isArray(courses)) { db.course_members = db.course_members.filter((c) => c.user_id !== id).concat(courses.map((c) => ({ course_id: c, user_id: id }))); }
    if (Array.isArray(kids)) { db.parent_children = db.parent_children.filter((p) => p.parent_id !== id).concat(kids.map((c) => ({ parent_id: id, child_id: c }))); }
  },
  async adminUpdate(u) {
    if (!isAdmin()) deny(); const x = db.users.find((y) => y.id === u.id); if (!x) return;
    if (u.display_name) x.display_name = u.display_name; if (u.role) x.role = u.role; if (typeof u.active === "boolean") x.active = u.active;
    this._links(u.id, u.course_ids, u.child_ids); save();
  },
  async adminReset(id, pw) { if (!isAdmin()) deny(); if (pw.length < 8) throw new Error("weak_password"); const x = db.users.find((y) => y.id === id); x.password = pw; x.must_change_password = true; save(); },
  async adminDelete(id) { if (!isAdmin() || id === me.id) deny(); db.users = db.users.filter((u) => u.id !== id); save(); },
  async saveCourse(c) { if (!isAdmin()) deny(); if (c.id) Object.assign(db.courses.find((x) => x.id === c.id) || {}, c); else db.courses.push({ ...c, id: uid() }); save(); },
  async deleteCourse(id) { if (!isAdmin()) deny(); db.courses = db.courses.filter((c) => c.id !== id); db.course_members = db.course_members.filter((c) => c.course_id !== id); save(); },
  async stats() {
    if (!isAdmin()) return null;
    const wk = new Date(); wk.setDate(wk.getDate() - ((wk.getDay() + 6) % 7)); wk.setHours(0, 0, 0, 0);
    const xpw = db.xp_events.filter((e) => new Date(e.created_at) >= wk);
    return wait({
      teachers: db.users.filter((u) => ["admin", "teacher"].includes(u.role)).length, parents: db.users.filter((u) => u.role === "parent").length,
      students: db.users.filter((u) => u.role === "student").length, courses: db.courses.length, posts: db.posts.length,
      messages_week: db.messages.filter((m) => Date.now() - new Date(m.created_at) < 7 * 864e5).length,
      learners_week: new Set(xpw.map((e) => e.user_id)).size, xp_week: xpw.reduce((s, e) => s + e.xp, 0),
      xp_days: [6, 5, 4, 3, 2, 1, 0].map((o) => ({ day: day(-o), xp: db.xp_events.filter((e) => e.created_at.slice(0, 10) === day(-o)).reduce((s, e) => s + e.xp, 0) })),
    });
  },
  // ---------- Bücher (Übungen aus "Deutsch in Dakhla") ----------
  // ---------- Codes promo (gleiche Regeln wie auf dem Server) ----------
  _promo() {
    db.promo_campaigns ||= [{ id: "pc1", name: "Small act. Big impact.", subtitle: "قطرة منك، أمل لغيرك.", discount: 50, course_ids: null, expires_on: null, story_required: false, adults_only: true, first_month_only: true, public_page: true, active: true, created_at: now(), by_lang: { en: 50, fr: 50, de: 100 } }];
    db.promo_codes ||= []; db.promo_red ||= [];
    return db;
  },
  _pNorm: (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, ""),
  _pCode() { const a = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; for (;;) { const r = crypto.getRandomValues(new Uint16Array(8)); const x = [...r].map((v) => a[v % a.length]).join(""); const c = `GRZ-${x.slice(0, 4)}-${x.slice(4)}`; if (!db.promo_codes.some((p) => this._pNorm(p.code) === this._pNorm(c))) return c; } },
  _pStatus(pc, cp) { return db.promo_red.some((r) => r.code_id === pc.id) ? "used" : !pc.active ? "disabled" : !cp.active ? "ended" : (cp.expires_on && cp.expires_on < day(0)) || (pc.expires_on && pc.expires_on < day(0)) ? "expired" : "valid"; },
  _pStaff() { if (!me?.can_finance && !me?.can_registry && me?.role !== "admin") deny(); this._promo(); },
  _pAdmin() { if (!(me?.role === "admin" || me?.can_finance)) deny(); this._promo(); },
  async promoPublic(code) { this._promo(); reg(); const pc = db.promo_codes.find((p) => this._pNorm(p.code) === this._pNorm(code)); const cp = pc && db.promo_campaigns.find((c) => c.id === pc.campaign_id);
    if (!pc || !cp.public_page) return wait(null);
    return wait({ code: pc.code, name: cp.name, subtitle: cp.subtitle, discount: cp.discount, story_required: cp.story_required, first_month_only: cp.first_month_only, expires_on: cp.expires_on, status: this._pStatus(pc, cp) }); },
  // Einfache Kampagne: ein QR für alle Tüten. Name + Sprache → eigener Code mit Ersparnis je Sprache.
  async promoClaim(name, lang) { this._promo(); const cp = db.promo_campaigns.find((c) => c.public_page && c.active); const disc = cp?.by_lang?.[lang];
    if (!cp || !disc || String(name || "").trim().length < 2) throw new Error("invalid");
    const r = { id: uid(), campaign_id: cp.id, code: this._pCode().replace(/^GRZ-(\w{4})-\w{4}$/, "GRZ-$1"), bag_no: null, note: String(name).trim().slice(0, 80), lang, discount: disc, expires_on: day(5), active: true, issued_by: null, issued_at: now() };
    db.promo_codes.push(r); save(); return wait({ code: r.code, name: r.note, lang, discount: disc, until: r.expires_on }); },
  async promoSend(code, phone) { this._promo(); const pc = db.promo_codes.find((p) => p.code === code); if (!pc) throw new Error("promo_unknown");
    if (!pc.sent) { pc.sent = now(); pc.phone = phone || null; (db.leads ||= []).unshift({ id: uid(), created_at: now(), name: pc.note, phone: phone || null, course_lang: { en: "English", fr: "Français", de: "Deutsch" }[pc.lang], level: null, for_whom: "adult", pref_time: null, message: `Blutspende · Code ${pc.code} · −${pc.discount} DH`, promo_code: pc.code, promo_discount: pc.discount, promo_until: pc.expires_on, promo_lang: pc.lang, source: "web", status: "new", trial_date: null, notes: null }); save(); }
    return wait({ ok: true }); },
  // ---------- Sitzplätze: Französisch-Gruppe nur für ISPITS (20 Plätze wie im Flugzeug) ----------
  _seats() {
    db.seat_groups ||= [{ id: "sg1", title: "Français · ISPITS", lang: "fr", seats: 20, price: 250, discount: 50, hold_days: 5, active: true }];
    db.seats ||= [[1, "Youssef"], [2, "Khadija"], [4, "Omar"], [6, "Aya"], [7, "Hamza"], [9, "Imane"], [10, "Mehdi"], [13, "Sara"], [15, "Anas"], [18, "Fatima"], [19, "Rania"], [20, "Bilal"]].map(([n, name]) => ({ group_id: "sg1", n, name, code: null, until: day(5) }));
    db.seats = db.seats.filter((s) => !s.until || s.until >= day(0)); // nicht bestätigt → Platz wird nach 5 Tagen wieder frei
    return db.seat_groups.find((g) => g.active);
  },
  async seatInfo() { const g = this._seats(); if (!g) return wait(null);
    return wait({ title: g.title, lang: g.lang, seats: g.seats, price: g.price, discount: g.discount, taken: db.seats.filter((s) => s.group_id === g.id).map((s) => ({ n: s.n, name: s.name })) }); },
  async seatTake(name, n) { const g = this._seats(); n = Number(n);
    if (!g || !(n >= 1 && n <= g.seats)) throw new Error("invalid");
    if (db.seats.some((s) => s.group_id === g.id && s.n === n)) throw new Error("seat_taken");
    if (db.seats.filter((s) => s.group_id === g.id).length >= g.seats) throw new Error("seats_full");
    const r = await this.promoClaim(name, g.lang);
    db.seats.push({ group_id: g.id, n, name: String(name).trim().split(/\s+/)[0].slice(0, 20), code: r.code, until: r.until }); save();
    await this.promoSend(r.code, null); // Rezeption sieht die Person sofort (ohne Telefon)
    const ld = db.leads.find((l) => l.promo_code === r.code); if (ld) { ld.message = `Französisch ISPITS · Platz ${Math.ceil(n / 4)}${"ABCD"[(n - 1) % 4]} · Code ${r.code} · −${r.discount} DH`; save(); }
    return wait({ ...r, seat: n }); },
  async seatWait(name, phone) { this._seats(); const ph = String(phone || "").replace(/[^\d+]/g, ""); if (ph.length < 8) throw new Error("invalid");
    (db.leads ||= []).unshift({ id: uid(), created_at: now(), name: String(name || "").trim().slice(0, 80) || "?", phone: ph, course_lang: "Français", level: null, for_whom: "adult", pref_time: null, message: "Warteliste Französisch ISPITS (Blutspende)", source: "web", status: "new", trial_date: null, notes: null }); save();
    return wait({ ok: true }); },
  async promoCampaigns() { this._pStaff(); const adm = me?.role === "admin" || !!me?.can_finance;
    return wait(db.promo_campaigns.map((cp) => { const codes = db.promo_codes.filter((p) => p.campaign_id === cp.id); return { ...cp, codes: codes.length, used: codes.filter((p) => db.promo_red.some((r) => r.code_id === p.id)).length, disabled: codes.filter((p) => !p.active && !db.promo_red.some((r) => r.code_id === p.id)).length, can_edit: adm }; })); },
  async promoCampaignSave(c) { this._pAdmin(); const v = { name: String(c.name || "").trim(), subtitle: c.subtitle || null, discount: Number(c.discount), course_ids: c.course_ids?.length ? c.course_ids : null, expires_on: c.expires_on || null, story_required: !!c.story_required, first_month_only: c.first_month_only !== false, public_page: !!c.public_page, active: c.active !== false };
    if (!(v.discount > 0) || v.name.length < 2) throw new Error("invalid");
    let cp = c.id && db.promo_campaigns.find((x) => x.id === c.id); if (cp) Object.assign(cp, v); else { cp = { id: uid(), created_at: now(), ...v }; db.promo_campaigns.unshift(cp); } save(); return wait({ ...cp }); },
  async promoGenerate(cid, n, note) { this._pAdmin(); if (!(n >= 1 && n <= 500)) throw new Error("invalid count"); const start = Math.max(0, ...db.promo_codes.filter((p) => p.campaign_id === cid).map((p) => p.bag_no || 0));
    const out = []; for (let i = 1; i <= n; i++) { const r = { id: uid(), campaign_id: cid, code: this._pCode(), bag_no: start + i, note: note || null, active: true, issued_by: me.id, issued_at: now() }; db.promo_codes.push(r); out.push(r); } save(); return wait(out); },
  async promoIssue(cid, note) { this._pStaff(); const cp = db.promo_campaigns.find((c) => c.id === cid); if (!cp) throw new Error("unknown campaign"); if (!cp.active || (cp.expires_on && cp.expires_on < day(0))) throw new Error("promo_ended");
    const r = { id: uid(), campaign_id: cid, code: this._pCode(), bag_no: null, note: note || null, active: true, issued_by: me.id, issued_at: now() }; db.promo_codes.push(r); save(); return wait({ ...r }); },
  async promoCodes(cid) { this._pStaff(); reg(); const cp = db.promo_campaigns.find((c) => c.id === cid);
    return wait(db.promo_codes.filter((p) => p.campaign_id === cid).sort((a, b) => (a.bag_no ?? 1e9) - (b.bag_no ?? 1e9) || a.issued_at.localeCompare(b.issued_at)).map((p) => { const r = db.promo_red.find((x) => x.code_id === p.id); return { id: p.id, code: p.code, bag_no: p.bag_no, note: p.note, issued_at: p.issued_at, status: this._pStatus(p, cp), student: r ? db.registry.find((s) => s.id === r.student_id)?.name : null, used_at: r?.created_at || null }; })); },
  async promoDisable(id) { this._pStaff(); if (db.promo_red.some((r) => r.code_id === id)) throw new Error("promo_used"); const p = db.promo_codes.find((x) => x.id === id); if (p) { p.active = false; p.disabled_at = now(); save(); } },
  _pFee(s) { return Number(s.monthly_fee) || Number(db.courses.find((c) => c.id === s.course_id)?.price) || 0; },
  _pFirst(s) { return !db.registry_payments.some((p) => p.student_id === s.id) && !s.last_payment; },
  async promoCheck(code, sid) { this._pStaff(); reg(); const pc = db.promo_codes.find((p) => this._pNorm(p.code) === this._pNorm(code)); if (!pc) return wait({ status: "unknown" });
    const cp = db.promo_campaigns.find((c) => c.id === pc.campaign_id); const status = this._pStatus(pc, cp); const red = db.promo_red.find((r) => r.code_id === pc.id);
    const out = { id: pc.id, code: pc.code, bag_no: pc.bag_no, status, campaign: { id: cp.id, name: cp.name, discount: cp.discount, story_required: cp.story_required, first_month_only: cp.first_month_only, expires_on: cp.expires_on, course_ids: cp.course_ids },
      used: red ? { at: red.created_at, final: red.final, discount: red.discount, student: db.registry.find((s) => s.id === red.student_id)?.name, payment_id: red.payment_id, staff: db.users.find((u) => u.id === red.staff_id)?.display_name } : null, eligible: null, why: null };
    if (pc.discount) out.campaign = { ...out.campaign, discount: pc.discount, lang: pc.lang, name: cp.name + " · " + pc.note };
    if (sid) { const s = db.registry.find((x) => x.id === sid); const fee = this._pFee(s); const disc = Math.min(pc.discount || cp.discount, fee);
      const cl = String(db.courses.find((c) => c.id === s.course_id)?.language || "").toLowerCase(); const langOk = !pc.lang || cl.startsWith({ en: "engl", fr: "fran", de: "deut" }[pc.lang]);
      const kid = !!s.is_kid || /kids|enfant|أطفال/i.test(db.courses.find((c) => c.id === s.course_id)?.name || "");
      out.why = status !== "valid" ? status : fee <= 0 ? "no_price" : cp.adults_only && kid ? "kids" : !s.course_id || !langOk || (cp.course_ids && !cp.course_ids.includes(s.course_id)) ? "course" : cp.first_month_only && !this._pFirst(s) ? "not_first" : null;
      Object.assign(out, { eligible: out.why === null, original: fee, discount: disc, final: fee - disc }); }
    return wait(out); },
  async promoCheckout(sid, code, storyOk, ins) {
    const c = await this.promoCheck(code, sid); if (c.status === "unknown") throw new Error("promo_unknown");
    if (c.status !== "valid") throw new Error("promo_" + c.status); if (c.campaign.story_required && !storyOk) throw new Error("promo_story_needed"); if (c.why) throw new Error("promo_" + c.why);
    const s = db.registry.find((x) => x.id === sid); const fee = c.original; const disc = c.discount; const fin = Math.max(fee - disc - Number(s.part_paid || 0), 0); const today = day(0);
    s._prev = { next_payday: s.next_payday ?? null, part_paid: Number(s.part_paid || 0), last_payment: s.last_payment ?? null, insurance: s.insurance ?? null, ins: Number(ins) || 0 };
    const credit = Number(s.part_paid || 0) + fin + disc; const m = Math.floor(credit / fee);
    if (m > 0) { const d = new Date((s.next_payday || today) + "T12:00:00"); d.setMonth(d.getMonth() + m); s.next_payday = d.toISOString().slice(0, 10); }
    s.part_paid = credit - m * fee; s.last_payment = today; s.active = true;
    const pay = { id: uid(), student_id: sid, amount: fin, discount: disc, paid_on: today, note: "Promo " + c.code }; db.registry_payments.push(pay);
    db.promo_red.push({ id: uid(), from: s._prev.next_payday || today, code_id: c.id, payment_id: pay.id, student_id: sid, course_id: s.course_id, original: fee, discount: disc, final: fin, story_confirmed: !!storyOk, staff_id: me.id, created_at: now() });
    if (Number(ins) > 0) { (db.extra_income ||= []).push({ id: uid(), created_at: now(), created_by: me.id, method: "cash", kind: "insurance", name: s.name, amount: Number(ins), student_id: sid, paid_on: today }); s.insurance = String(ins); }
    save(); return wait({ student: { ...s }, original: fee, discount: disc, final: fin, payment_id: pay.id, code: c.code }); },
  async myGifts() { this._promo(); reg(); const kids = db.parent_children.filter((p) => p.parent_id === me.id).map((p) => p.child_id);
    return wait(db.promo_red.map((r) => { const s = db.registry.find((x) => x.id === r.student_id); if (!s?.profile_id || !(s.profile_id === me.id || kids.includes(s.profile_id))) return null;
      const pc = db.promo_codes.find((p) => p.id === r.code_id); const cp = db.promo_campaigns.find((c) => c.id === pc.campaign_id); const p = db.registry_payments.find((x) => x.id === r.payment_id);
      return { id: r.id, code: pc.code, campaign: cp.name, student: s.name, profile_id: s.profile_id, course: db.courses.find((c) => c.id === r.course_id)?.name || "", original: r.original, discount: r.discount, final: r.final, at: r.created_at, payment_id: r.payment_id, paid_on: p?.paid_on }; }).filter(Boolean).reverse()); },
  async myCards() {
    reg(); const kids = db.parent_children.filter((p) => p.parent_id === me.id).map((p) => p.child_id);
    return wait(db.registry.filter((s) => s.active !== false && s.profile_id && (s.profile_id === me.id || kids.includes(s.profile_id))).map((s) => {
      const c = db.courses.find((x) => x.id === s.course_id) || {};
      return { id: s.id, no: 100 + Number(String(s.id).replace(/\D/g, "") || 0), name: s.name, profile_id: s.profile_id, is_kid: !!s.is_kid, course_id: c.id, course: c.name, course_level: c.level, language: c.language, days: c.days, time_range: c.time_range, room: c.room, teacher: c.teacher_name,
        next_payday: s.next_payday, last_payment: s.last_payment, monthly_fee: s.monthly_fee, level: s.level, level_at: s.level_at, last_exam: s.last_exam || null, since: s.since || null, book: (db.books || {})[s.profile_id] || null };
    }));
  },
  async myBook() { return wait(((db.books ||= {})[me.id]) || {}); },
  async saveMyBook(data) { (db.books ||= {})[me.id] = data; save(); return wait(true); },
  async sendBookWrite(w) { const row = { id: uid(), user_id: me.id, ...w, created_at: now(), feedback: null, ok: null }; (db.bwrites ||= []).push(row); save(); return wait(row); },
  async myBookWrites() { return wait((db.bwrites || []).filter((w) => w.user_id === me.id)); },
  async courseBook(cid) {
    if (!isStaff()) deny(); reg();
    return wait(db.registry.filter((s) => s.course_id === cid && s.active && s.profile_id).map((s) => ({ name: s.name, profile_id: s.profile_id, data: (db.books || {})[s.profile_id] || null })));
  },
  async courseBookWrites(cid) {
    if (!isStaff()) deny(); reg(); const ids = db.registry.filter((s) => s.course_id === cid && s.profile_id).map((s) => s.profile_id);
    return wait((db.bwrites || []).filter((w) => ids.includes(w.user_id)).map((w) => ({ ...w, name: db.registry.find((s) => s.profile_id === w.user_id)?.name || "" })).sort((a, b) => b.created_at.localeCompare(a.created_at)));
  },
  async answerBookWrite(id, feedback, ok) { if (!isStaff()) deny(); const w = (db.bwrites || []).find((x) => x.id === id); if (!w) deny(); Object.assign(w, { feedback, ok, fb_at: now(), fb_by: me.id }); save(); return wait(w); },
};
const listeners = new Set();

// Kassenbuch im Demo (gleiche Rechnung wie cash_status auf dem Server)
const demoIn = (d) => [...db.registry_payments, ...(db.extra_income || [])].filter((p) => (p.method || "cash") === "cash" && d(p.paid_on)).reduce((s, p) => s + Number(p.amount), 0);
const demoOut = (d) => (db.cash_movements || []).filter((m) => !m.voided_at && d(m.day)).reduce((s, m) => s + Number(m.amount), 0);
function demoBalance(upto) { const o = db.cash_opening; if (!o || upto < o.day) return null; const f = (x) => x >= o.day && x <= upto; return o.amount + demoIn(f) - demoOut(f); }
function demoCash(day) { const eq = (x) => x === day; return { opening: db.cash_opening || null, balance: demoBalance("9999-12-31"), day_in: demoIn(eq), day_out: demoOut(eq), day_end: demoBalance(day), movements: (db.cash_movements || []).filter((m) => m.day === day).reverse(), counts: (db.cash_counts || []).slice(0, 8) }; }
