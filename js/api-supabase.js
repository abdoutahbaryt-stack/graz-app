// Echte Verbindung zu Supabase. Alle Zugriffsregeln prüft der Server (RLS).
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
import { CONFIG } from "./config.js";

const sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
// Handy-Apps schlafen im Hintergrund – dann läuft die Anmeldung ab. Beim Zurückkommen sofort auffrischen.
async function fresh() {
  const { data } = await sb.auth.getSession();
  const exp = data?.session?.expires_at || 0;
  if (!data?.session) throw new Error("not_signed_in");
  if (exp * 1000 < Date.now() + 60000) { const r = await sb.auth.refreshSession(); if (r.error) throw new Error("not_signed_in"); }
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") { sb.auth.startAutoRefresh(); fresh().catch(() => {}); } else sb.auth.stopAutoRefresh();
});
const STAFFROOM = "00000000-0000-0000-0000-000000000001";
let me = null;
const must = ({ data, error }) => { if (error) throw error; return data; };
const safe = (n) => String(n || "datei").normalize("NFKD").replace(/[^\w.-]+/g, "_").slice(-80);
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };

async function signed(bucket, paths) {
  // Tierbild-Codes ("av:…") sind keine Dateien: unverändert zurückgeben
  const out = {}; paths.filter((x) => x && x.startsWith("av:")).forEach((x) => { out[x] = x; });
  const list = [...new Set(paths.filter((x) => x && !x.startsWith("av:")))]; if (!list.length) return out;
  const res = must(await sb.storage.from(bucket).createSignedUrls(list, 3600));
  res.forEach((x) => { if (x.signedUrl) out[x.path] = x.signedUrl; }); return out;
}
async function fn(action, payload = {}) {
  await fresh(); // frischt eine abgelaufene Anmeldung automatisch auf
  let { data, error } = await sb.functions.invoke("admin-users", { body: { action, ...payload } });
  if (error && error.context && error.context.status === 401) {
    await sb.auth.refreshSession();
    ({ data, error } = await sb.functions.invoke("admin-users", { body: { action, ...payload } }));
  }
  if (error) { let msg = error.message; try { const b = await error.context.json(); msg = b.error || msg; } catch (e) { /* keine Details */ } throw new Error(msg); }
  if (data && data.error) throw new Error(data.error);
  return data;
}

const localDay = () => { const x = new Date(); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
export const api = {
  demo: false,
  async session() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return null;
    const p = must(await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle());
    if (!p) { await sb.auth.signOut(); return null; }
    if (!p.active) { await sb.auth.signOut(); throw new Error("locked"); }
    if (p.avatar_path) p.avatar_url = (await signed("avatars", [p.avatar_path]))[p.avatar_path] || null;
    me = p; return p;
  },
  async signIn(username, password) {
    const email = `${String(username).trim().toLowerCase()}@${CONFIG.LOGIN_DOMAIN}`;
    must(await sb.auth.signInWithPassword({ email, password }));
    return this.session();
  },
  async signOut() { await sb.auth.signOut(); me = null; },
  async changePassword(pw, current) {
    if (current !== undefined) {
      const { error } = await sb.auth.signInWithPassword({ email: `${me.username}@${CONFIG.LOGIN_DOMAIN}`, password: current });
      if (error) throw new Error("wrong_password");
    }
    must(await sb.auth.updateUser({ password: pw }));
    must(await sb.from("profiles").update({ must_change_password: false }).eq("id", me.id));
    me.must_change_password = false;
  },
  async setLang(l) { if (me) await sb.from("profiles").update({ lang: l }).eq("id", me.id); },

  async courses() { return must(await sb.from("courses").select("*").order("name")); },
  async myCourseIds() { const d = must(await sb.rpc("my_course_ids")); return (d || []).map((x) => (typeof x === "string" ? x : x.my_course_ids)); },
  async children() {
    const rows = must(await sb.from("parent_children").select("child_id").eq("parent_id", me.id));
    const ids = rows.map((r) => r.child_id); const n = await this.names(ids);
    return ids.map((id) => ({ id, display_name: n[id]?.display_name || "" }));
  },
  async names(ids) {
    const list = [...new Set(ids.filter(Boolean))]; if (!list.length) return {};
    const d = must(await sb.rpc("get_names", { ids: list }));
    const urls = await signed("avatars", d.map((x) => x.avatar_path));
    return Object.fromEntries(d.map((x) => [x.id, { ...x, avatar_url: urls[x.avatar_path] || null }]));
  },

  // ---------- Feed ----------
  async posts() {
    const posts = must(await sb.from("posts").select("*").order("created_at", { ascending: false }).limit(60));
    const ids = posts.map((p) => p.id); if (!ids.length) return [];
    const [likes, comments, acks] = await Promise.all([
      sb.from("post_likes").select("post_id,user_id").in("post_id", ids).then(must),
      sb.from("post_comments").select("*").in("post_id", ids).order("created_at").then(must),
      sb.from("post_acks").select("post_id,user_id").in("post_id", ids).then(must),
    ]);
    const urls = await signed("posts", posts.map((p) => p.image_path));
    return posts.map((p) => ({
      ...p, image_url: urls[p.image_path] || null,
      likes: likes.filter((l) => l.post_id === p.id).length,
      liked: likes.some((l) => l.post_id === p.id && l.user_id === me.id),
      comments: comments.filter((c) => c.post_id === p.id),
      acked: acks.some((a) => a.post_id === p.id && a.user_id === me.id),
      ack_count: acks.filter((a) => a.post_id === p.id).length,
    }));
  },
  async createPost({ kind, course_id, title, body, needs_ack, file }) {
    let image_path = null;
    if (file) { image_path = `${me.id}/${Date.now()}-${safe(file.name)}`; must(await sb.storage.from("posts").upload(image_path, file, { contentType: file.type })); }
    must(await sb.from("posts").insert({ kind, course_id: course_id || null, title: title || null, body, needs_ack: !!needs_ack, image_path, author_id: me.id }));
  },
  async deletePost(p) { must(await sb.from("posts").delete().eq("id", p.id)); if (p.image_path) await sb.storage.from("posts").remove([p.image_path]); },
  async toggleLike(id, on) {
    if (on) must(await sb.from("post_likes").insert({ post_id: id, user_id: me.id }));
    else must(await sb.from("post_likes").delete().eq("post_id", id).eq("user_id", me.id));
  },
  async addComment(post_id, body) { must(await sb.from("post_comments").insert({ post_id, body, user_id: me.id })); },
  async deleteComment(id) { must(await sb.from("post_comments").delete().eq("id", id)); },
  async ack(post_id) { must(await sb.from("post_acks").insert({ post_id, user_id: me.id })); },
  async ackList(post_id) { return must(await sb.rpc("ack_list", { p: post_id })); },

  // ---------- Schule ----------
  async events() { return must(await sb.from("events").select("*").gte("date", today()).order("date").limit(200)); },
  async addEvent(e) { must(await sb.from("events").insert({ ...e, course_id: e.course_id || null })); },
  async deleteEvent(id) { must(await sb.from("events").delete().eq("id", id)); },
  async homework() {
    const since = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
    const [hw, done] = await Promise.all([
      sb.from("homework").select("*").gte("due", since).order("due").limit(300).then(must),
      sb.from("homework_done").select("homework_id").eq("user_id", me.id).then(must),
    ]);
    const d = new Set(done.map((x) => x.homework_id));
    const ids = hw.map((h) => h.id); let subs = [];
    if (ids.length) subs = (await sb.from("homework_submissions").select("homework_id, user_id, feedback, checked_at").in("homework_id", ids)).data || [];
    const staff = ["admin", "teacher"].includes(me.role);
    return hw.map((h) => { const s = subs.filter((x) => x.homework_id === h.id); return { ...h, done: d.has(h.id), sub_count: staff ? s.length : undefined, my_sub: staff ? null : s.find((x) => x.user_id === me.id) || null }; });
  },
  async submissions(homework_id) {
    const rows = must(await sb.from("homework_submissions").select("*").eq("homework_id", homework_id).order("created_at", { ascending: false }));
    const urls = await signed("submissions", rows.map((r) => r.path));
    return rows.map((r) => ({ ...r, url: urls[r.path] || null }));
  },
  async submitHomework(homework_id, file) {
    await fresh(); const path = `${homework_id}/${me.id}/${Date.now()}.jpg`;
    must(await sb.storage.from("submissions").upload(path, file, { contentType: "image/jpeg" }));
    must(await sb.from("homework_submissions").insert({ homework_id, path }));
    await sb.from("homework_done").upsert({ homework_id, user_id: me.id });
  },
  async feedbackSubmission(id, feedback) { await fresh(); must(await sb.from("homework_submissions").update({ feedback, checked_by: me.id, checked_at: new Date().toISOString() }).eq("id", id)); },
  async addHomework(h) { must(await sb.from("homework").insert(h)); },
  async deleteHomework(id) { must(await sb.from("homework").delete().eq("id", id)); },
  async setDone(id, on) {
    if (on) must(await sb.from("homework_done").upsert({ homework_id: id, user_id: me.id }));
    else must(await sb.from("homework_done").delete().eq("homework_id", id).eq("user_id", me.id));
  },
  async timetable(course_id) { return must(await sb.from("timetable_slots").select("*").eq("course_id", course_id)); },
  async saveTimetable(course_id, slots) {
    must(await sb.from("timetable_slots").delete().eq("course_id", course_id));
    if (slots.length) must(await sb.from("timetable_slots").insert(slots.map((s) => ({ ...s, course_id }))));
  },
  async sickNotes() { return must(await sb.from("sick_notes").select("*").order("created_at", { ascending: false }).limit(100)); },
  async sendSick(n) { must(await sb.from("sick_notes").insert({ ...n, sender_id: me.id })); },
  async markSickSeen(id) { must(await sb.from("sick_notes").update({ seen: true }).eq("id", id)); },

  // ---------- Nachrichten ----------
  STAFFROOM,
  async conversations() { return must(await sb.rpc("my_conversations")); },
  async messages(conversation_id) {
    const rows = must(await sb.from("messages").select("*").eq("conversation_id", conversation_id).order("created_at", { ascending: false }).limit(300));
    rows.reverse(); const urls = await signed("attachments", rows.map((m) => m.attachment_path));
    return rows.map((m) => ({ ...m, attachment_url: urls[m.attachment_path] || null }));
  },
  async sendMessage(conversation_id, body, file) {
    let att = {};
    if (file) {
      const path = `${conversation_id}/${Date.now()}-${safe(file.name)}`;
      must(await sb.storage.from("attachments").upload(path, file, { contentType: file.type }));
      att = { attachment_path: path, attachment_name: file.name, attachment_type: file.type };
    }
    must(await sb.from("messages").insert({ conversation_id, body: body || null, sender_id: me.id, ...att }));
  },
  async recentMessages() { return must(await sb.from("messages").select("id, conversation_id, sender_id, body, attachment_name, created_at").order("created_at", { ascending: false }).limit(200)); },
  async vapidPublic() { return must(await sb.rpc("get_vapid_public")); },
  async startDirect(other) { return must(await sb.rpc("start_direct", { other })); },
  async contacts() {
    const d = must(await sb.rpc("list_contacts")); const urls = await signed("avatars", d.map((x) => x.avatar_path));
    return d.map((x) => ({ ...x, avatar_url: urls[x.avatar_path] || null }));
  },
  async uploadAvatar(file) {
    await fresh();
    const path = `${me.id}/${Date.now()}.jpg`; const old = me.avatar_path?.startsWith("av:") ? null : me.avatar_path;
    must(await sb.storage.from("avatars").upload(path, file, { contentType: "image/jpeg" }));
    must(await sb.from("profiles").update({ avatar_path: path }).eq("id", me.id));
    if (old) await sb.storage.from("avatars").remove([old]);
    me.avatar_path = path; me.avatar_url = (await signed("avatars", [path]))[path] || null; return me.avatar_url;
  },
  async removeAvatar() {
    const old = me.avatar_path; must(await sb.from("profiles").update({ avatar_path: null }).eq("id", me.id));
    if (old && !old.startsWith("av:")) await sb.storage.from("avatars").remove([old]); me.avatar_path = null; me.avatar_url = null;
  },
  async markRead(c) { await sb.rpc("mark_read", { c }); },
  subscribe(cb) {
    const ch = sb.channel("msgs").on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (p) => cb(p.new)).subscribe();
    return () => sb.removeChannel(ch);
  },

  // ---------- Lernen ----------
  async lessons() { return must(await sb.from("lessons").select("*").order("created_at", { ascending: false })); },
  async addLesson(l) { must(await sb.from("lessons").insert({ ...l, course_id: l.course_id || null })); },
  async deleteLesson(id) { must(await sb.from("lessons").delete().eq("id", id)); },
  async progress() {
    const [p, info] = await Promise.all([sb.from("progress").select("*").eq("user_id", me.id).maybeSingle(), sb.rpc("my_learn_info")]);
    return { ...(must(p) || { xp: 0, streak: 0, last_day: null, lessons: {} }), ...(info.error ? {} : info.data || {}) };
  },
  // „Deine Klasse heute“ (v42). Ohne v42 auf dem Server: null → keine Karte
  async classFeed() {
    const { data, error } = await sb.rpc("class_feed"); if (error || !data) { if (error) console.warn(error); return null; }
    const all = [...(data.members || []), ...(data.events || [])]; const urls = await signed("avatars", all.map((r) => r.avatar_path));
    const fix = (r) => ({ ...r, avatar_url: r.avatar_path ? urls[r.avatar_path] || null : null });
    return { members: (data.members || []).map(fix), events: (data.events || []).map(fix) };
  },
  async saveBoardPrefs(v) { must(await sb.rpc("save_board_prefs", { p_private: "lb_private" in v ? !!v.lb_private : null, p_insta: "insta_ok" in v ? !!v.insta_ok : null })); },
  async saveAvatarCode(code) {
    if (!/^av:[a-z]+,[0-9a-f]{6},[a-z]+,[a-z]+,[a-z]+$/.test(code)) throw new Error("bad avatar");
    const old = me.avatar_path; must(await sb.from("profiles").update({ avatar_path: code }).eq("id", me.id));
    if (old && !old.startsWith("av:")) await sb.storage.from("avatars").remove([old]);
    me.avatar_path = code; me.avatar_url = code; return code;
  },
  async addXp(xp, key, stars) {
    const p = await this.progress(); const td = today();
    const y = new Date(Date.now() - 864e5); y.setMinutes(y.getMinutes() - y.getTimezoneOffset());
    const streak = p.last_day === td ? p.streak || 1 : p.last_day === y.toISOString().slice(0, 10) ? (p.streak || 0) + 1 : 1;
    const lessons = { ...(p.lessons || {}) }; lessons[key] = Math.max(lessons[key] || 0, stars);
    const next = { user_id: me.id, xp: (p.xp || 0) + xp, streak, last_day: td, lessons };
    must(await sb.from("progress").upsert(next));
    must(await sb.from("xp_events").insert({ user_id: me.id, xp: Math.min(xp, 50) }));
    return next;
  },
  async leaderboard() {
    const rows = must(await sb.rpc("leaderboard")) || []; const urls = await signed("avatars", rows.map((r) => r.avatar_path));
    return rows.map((r) => ({ ...r, avatar_url: r.avatar_path ? urls[r.avatar_path] || null : null }));
  },

  // ---------- Datenschutz, Backup ----------
  async saveConsent(photo) {
    const patch = { consent_at: new Date().toISOString(), photo_consent: !!photo };
    must(await sb.from("profiles").update(patch).eq("id", me.id)); Object.assign(me, patch);
  },
  async backup() { return fn("backup"); },

  // ---------- Anwesenheit & Ergebnisse ----------
  async attendanceFor(course_id, day) { return must(await sb.from("attendance").select("*").eq("course_id", course_id).eq("day", day)); },
  async saveAttendance(course_id, day, rows) { if (rows.length) must(await sb.from("attendance").upsert(rows.map((r) => ({ course_id, day, student_id: r.student_id, status: r.status, marked_by: me.id })))); },
  async myAttendance() { return must(await sb.from("attendance").select("*").order("day", { ascending: false }).limit(300)); },
  async results() { return must(await sb.from("results").select("*").order("day", { ascending: false }).limit(500)); },
  async addResult(r) { must(await sb.from("results").insert({ ...r, course_id: r.course_id || null, created_by: me.id })); },
  async deleteResult(id) { must(await sb.from("results").delete().eq("id", id)); },

  // ---------- Kurs-Chats, Nachrichten löschen ----------
  async courseChat(course_id) { return must(await sb.rpc("course_chat", { c: course_id })); },
  async deleteMessage(id) { must(await sb.from("messages").delete().eq("id", id)); },

  // ---------- Push ----------
  async pushSubscribe(sub) { const j = sub.toJSON(); must(await sb.from("push_subscriptions").upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_id: me.id })); },
  async pushUnsubscribe(endpoint) { await sb.from("push_subscriptions").delete().eq("endpoint", endpoint); },

  // ---------- Lehrer-Bereich ----------
  async teacherOverview() { return fn("teacher_overview"); },
  async teacherCreateStudent(p) { return fn("teacher_create_student", p); },
  async teacherAddStudent(course_id, student_id) { return fn("teacher_add_student", { course_id, student_id }); },
  async teacherRemoveStudent(course_id, student_id) { return fn("teacher_remove_student", { course_id, student_id }); },
  async teacherResetPassword(student_id, password) { return fn("teacher_reset_password", { student_id, password }); },

  // ---------- Finanzen (nur Besitzer, vom Server geschützt) ----------
  // ---------- Zahlungen (Schul-Tabelle) ----------
  async payOverview() {
    await fresh();
    const soon = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    const m = new Date(); const from = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}-01`;
    const [students, courses, pays] = await Promise.all([
      sb.from("registry_students").select("id,name,phone,course_id,monthly_fee,signing_date,next_payday,last_payment,whatsapp_note,active,notes,insurance,part_paid,level,level_source,level_at,stop_reason,stop_note,stopped_at,share,share_from,is_kid,parent_name,msg_lang,profile_id").order("name").then(must),
      sb.from("courses").select("id,name,price,teacher_name,days,time_range,room,active,capacity,language").order("name").then(must),
      sb.from("registry_payments").select("amount").gte("paid_on", from).then(must),
    ]);
    const extras = must(await sb.from("extra_income").select("amount").gte("paid_on", from));
    const st = await sb.from("finance_settings").select("grace_days").eq("id", 1).maybeSingle();
    return { students, courses, income: [...pays, ...extras].reduce((s, p) => s + Number(p.amount), 0), grace: st.data?.grace_days ?? 5 };
  },
  async payOverdueCount() {
    const st = await sb.from("finance_settings").select("grace_days").eq("id", 1).maybeSingle();
    const limit = new Date(Date.now() - (st.data?.grace_days ?? 5) * 864e5).toISOString().slice(0, 10);
    const { count } = await sb.from("registry_students").select("id", { count: "exact", head: true }).eq("active", true).or(`next_payday.lt.${limit},next_payday.is.null`);
    return count || 0;
  },
  async setGraceDays(n) { await fresh(); must(await sb.from("finance_settings").update({ grace_days: n }).eq("id", 1)); },
  async payReport() {
    await fresh();
    const all = async (q) => { const out = []; for (let i = 0; ; i += 1000) { const rows = must(await q().range(i, i + 999)); out.push(...rows); if (rows.length < 1000) return out; } };
    const [history, costs, payments, courses, shares, extras] = await Promise.all([
      sb.from("month_history").select("*").order("month").then(must),
      sb.from("month_costs").select("*").order("created_at").then(must),
      all(() => sb.from("registry_payments").select("amount, paid_on, student:registry_students(id,course_id,signing_date)").order("paid_on")),
      sb.from("courses").select("id,name,teacher_name,language").then(must),
      sb.from("teacher_shares").select("*").then(must),
      all(() => sb.from("extra_income").select("kind, amount, paid_on").order("paid_on")),
    ]);
    return { history, costs, courses, shares, extras, payments: payments.map((p) => ({ amount: p.amount, paid_on: p.paid_on, course_id: p.student?.course_id || null, student_id: p.student?.id || null, signing_date: p.student?.signing_date || null })) };
  },
  async setTeacherShare(name, percent, fixed, per) { await fresh(); must(await sb.from("teacher_shares").upsert({ teacher_name: name, percent, fixed_amount: fixed, per_student: per ?? null })); },
  async addMonthCost(month, label, amount) { await fresh(); must(await sb.from("month_costs").insert({ month, label, amount })); },
  async deleteMonthCost(id) { await fresh(); must(await sb.from("month_costs").delete().eq("id", id)); },
  async copyMonthCosts(from, to) {
    await fresh();
    const rows = must(await sb.from("month_costs").select("label, amount").eq("month", from));
    if (rows.length) must(await sb.from("month_costs").insert(rows.map((r) => ({ ...r, month: to }))));
  },
  async payRecord(id, amount, ins) {
    await fresh();
    return must(await sb.rpc("record_desk_payment", { s: id, amt: amount, d: localDay(), meth: "cash", note: "App", ins: ins || null }));
  },
  // ---------- Anfragen / Kasse / Quittung ----------
  async leads() { return must(await sb.from("leads").select("*").order("created_at", { ascending: false }).limit(300)); },
  async addLead(l) { await fresh(); return must(await sb.from("leads").insert(l).select().single()); },
  async updateLead(id, patch) { await fresh(); must(await sb.from("leads").update(patch).eq("id", id)); },
  async deleteLead(id) { await fresh(); must(await sb.from("leads").delete().eq("id", id)); },
  async newLeadCount() { const { count } = await sb.from("leads").select("id", { count: "exact", head: true }).eq("status", "new"); return count || 0; },
  async staffNames() { return must(await sb.rpc("staff_names")); },
  async cashDay(day) {
    await fresh();
    const from = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
    const [payments, closings, extras, status] = await Promise.all([
      sb.from("registry_payments").select("id, student_id, amount, method, note, created_at, created_by, paid_on").eq("paid_on", day).order("created_at", { ascending: false }).then(must),
      sb.from("cash_closings").select("*").gte("day", from).order("day", { ascending: false }).then(must),
      sb.from("extra_income").select("*").eq("paid_on", day).then(must),
      sb.rpc("cash_status", { d: day }).then(must),
    ]);
    return { payments: [...payments, ...extras].sort((a, b) => b.created_at.localeCompare(a.created_at)), closings, status };
  },
  async absenceReport(d) { return must(await sb.rpc("absence_report", { d })); },
  async addCashMovement(x) { await fresh(); return must(await sb.rpc("add_cash_movement", { k: x.kind, amt: x.amount, who: x.who, why: x.why || null, d: x.day })); },
  async voidCashMovement(id) { await fresh(); must(await sb.rpc("void_cash_movement", { mid: id })); },
  async recordCashCount(amount, why) { await fresh(); return must(await sb.rpc("record_cash_count", { amt: amount, why: why || null })); },
  async setCashOpening(amount, day) { await fresh(); must(await sb.rpc("set_cash_opening", { amt: amount, d: day })); },
  async saveClosing(c) { await fresh(); must(await sb.from("cash_closings").upsert({ ...c, user_id: me.id }, { onConflict: "day,user_id" })); },
  async confirmClosing(id) { await fresh(); must(await sb.from("cash_closings").update({ confirmed_by: me.id, confirmed_at: new Date().toISOString() }).eq("id", id)); },
  async lastPayment(student_id) { return must(await sb.from("registry_payments").select("*").eq("student_id", student_id).order("paid_on", { ascending: false }).order("created_at", { ascending: false }).limit(1).maybeSingle()); },
  async examResults(ids) { if (!ids.length) return []; return must(await sb.from("exam_attempts").select("*").in("user_id", ids).order("created_at", { ascending: false }).limit(1000)); },
  async saveExam(r) { must(await sb.from("exam_attempts").insert(r)); },
  async examHistory() { return must(await sb.from("exam_attempts").select("*").eq("user_id", me.id).order("created_at", { ascending: false }).limit(50)); },
  async monthlyStats(n) { return must(await sb.rpc("monthly_stats", { n_months: n })); },
  async setCapacity(id, capacity) { await fresh(); must(await sb.from("courses").update({ capacity }).eq("id", id)); },
  async myPayments() { return must(await sb.rpc("my_payment_status")) || []; },
  // ---------- Klassenbuch / Material ----------
  async lessonLog(course_id) { return must(await sb.from("lesson_log").select("*").eq("course_id", course_id).order("day", { ascending: false }).order("created_at", { ascending: false }).limit(60)); },
  async addLessonLog(r) { await fresh(); must(await sb.from("lesson_log").insert(r)); },
  async deleteLessonLog(id) { await fresh(); must(await sb.from("lesson_log").delete().eq("id", id)); },
  async materials(course_id) {
    const rows = must(await sb.from("course_materials").select("*").eq("course_id", course_id).order("created_at", { ascending: false }));
    const urls = await signed("materials", rows.map((m) => m.path).filter(Boolean));
    return rows.map((m) => ({ ...m, href: m.url || (m.path ? urls[m.path] : null) }));
  },
  async addMaterial({ course_id, title, url, file }) {
    await fresh(); let path = null;
    if (file) { path = `${course_id}/${Date.now()}-${safe(file.name)}`; must(await sb.storage.from("materials").upload(path, file, { contentType: file.type || "application/octet-stream" })); }
    must(await sb.from("course_materials").insert({ course_id, title, url, path, mime: file?.type || null, size_bytes: file?.size || null }));
  },
  async deleteMaterial(m) { await fresh(); must(await sb.from("course_materials").delete().eq("id", m.id)); if (m.path) await sb.storage.from("materials").remove([m.path]); },
  async teacherDue() { return must(await sb.rpc("teacher_due_students")); },
  async paySetActive(id, active, stop) { await fresh(); must(await sb.from("registry_students").update(active ? { active, stop_reason: null, stop_note: null, stopped_at: null } : { active, stop_reason: stop?.reason || null, stop_note: stop?.note || null }).eq("id", id)); },
  async examsDue() { return must(await sb.rpc("exams_due")); },
  async saveLevelExam(n) { await fresh(); return must(await sb.rpc("save_level_exam", { n })); },
  // Einstufungstest Deutsch: Lösungen und Punkte nur auf dem Server (SQL: einstufungstest-supabase.sql)
  async dtMine() { return must(await sb.rpc("dt_mine")); },
  async dtSave(n) { return must(await sb.rpc("dt_save", { n })); },
  async dtSubmit(n) { await fresh(); return must(await sb.rpc("dt_submit", { n })); },
  async dtList() { return must(await sb.rpc("dt_list")); },
  async dtSetLevel(id, level) { await fresh(); return must(await sb.rpc("dt_set_level", { aid: id, lv: level })); },
  async myPlacement() { return must(await sb.rpc("my_placement")); },
  async submitMyLevel(n) { await fresh(); return must(await sb.rpc("submit_my_level", { n })); },
  async openExam(id) { await fresh(); return must(await sb.rpc("open_exam", { sid: id })); },
  async savePlacementLevel(n) { await fresh(); return must(await sb.rpc("save_placement_level", { n })); },
  async teacherLoyalty() { return must(await sb.rpc("teacher_loyalty")); },
  async studentStats(who) { return must(await sb.rpc("teacher_student_stats", { who: who || null })); },
  async payAddStudent(n) {
    await fresh();
    let row = must(await sb.from("registry_students").insert({ name: n.name, phone: n.phone, course_id: n.course_id, monthly_fee: n.monthly_fee, signing_date: n.start, next_payday: n.start, insurance: n.insurance || null, notes: n.notes || null, active: true, level: n.level, level_source: n.level_source || "test" }).select("id,name,phone,course_id,monthly_fee,signing_date,next_payday,last_payment,whatsapp_note,active,notes,insurance,part_paid,level,level_source").single());
    if (n.paid && n.monthly_fee) row = must(await sb.rpc("record_desk_payment", { s: row.id, amt: n.monthly_fee, d: localDay(), meth: "cash", note: "Erste Zahlung" }));
    return row;
  },
  async paySetDate(id, next_payday) { await fresh(); must(await sb.from("registry_students").update({ next_payday }).eq("id", id)); },
  async payDetails(id, patch) { await fresh(); must(await sb.from("registry_students").update(patch).eq("id", id)); },
  async addExtra(x) { await fresh(); must(await sb.from("extra_income").insert({ ...x, created_by: me.id })); },
  async deleteExtra(id) { await fresh(); must(await sb.from("extra_income").delete().eq("id", id)); },
  async payUndo(id) { await fresh(); return must(await sb.rpc("undo_desk_payment", { s: id })); },
  async progressNotes(cid) { return must(await sb.rpc("progress_notes_for", { cid })); },
  async saveProgressNote(n) { await fresh(); return must(await sb.rpc("save_progress_note", { n })); },
  async myProgressNotes() { return must(await sb.rpc("my_progress_notes")); },
  async roster(cid) { await fresh(); return must(await sb.rpc("teacher_roster", { cid })); },
  async lessonBlock(course_id, day) { const r = must(await sb.from("lesson_blocks").select("note").eq("course_id", course_id).eq("day", day)); return r[0] || null; },
  async setLessonBlock(course_id, day, blocked, why) { await fresh(); return must(await sb.rpc("set_lesson_block", { cid: course_id, d: day, blocked, why: why || null })); },
  async regAttendance(course_id, day) { return must(await sb.from("registry_attendance").select("student_id,status").eq("course_id", course_id).eq("day", day)); },
  async setRegAttendance(course_id, day, rows) { await fresh(); must(await sb.from("registry_attendance").upsert(rows.map((r) => ({ course_id, day, student_id: r.student_id, status: r.status, marked_by: me.id, updated_at: new Date().toISOString() })))); },
  async myPayPreview() { return must(await sb.rpc("my_pay_preview")); },
  // Monat auf einen Blick, Lehrkraft des Monats, Anrufe (v49)
  async monthStats() { return must(await sb.rpc("month_stats")); },
  async announceWinner(tn, score, reasons) { await fresh(); return must(await sb.rpc("announce_winner", { p_teacher: tn, p_score: score, p_reasons: reasons })); },
  async callsToday() { return must(await sb.rpc("calls_today")); },
  async callSave(sid, a) { await fresh(); must(await sb.rpc("call_save", { p_student: sid, p_answers: a })); },
  // Meinung der Lehrkräfte (v48)
  async opinionMine() { return must(await sb.rpc("opinion_mine")); },
  async opinionSend(liked, disliked, change, idea) { await fresh(); must(await sb.rpc("opinion_send", { p_liked: liked, p_disliked: disliked, p_change: change, p_idea: idea })); },
  async opinionResults() { return must(await sb.rpc("opinion_results")); },
  // Anmeldung mit Flugzeugen (v45)
  async regPlanes() { return must(await sb.rpc("reg_planes")) || []; },
  async regBank() { return must(await sb.rpc("reg_bank")); },
  async regTake(course, n, name, phone) { return must(await sb.rpc("reg_take", { p_course: course, p_seat: Number(n), p_name: name, p_phone: phone })); },
  async regStaff() { return must(await sb.rpc("reg_staff")) || []; },
  async regSet(course, n, action, name, phone) { must(await sb.rpc("reg_set", { p_course: course, p_seat: Number(n), p_action: action, p_name: name || null, p_phone: phone || null })); },
  async regSetBank(v) { await fresh(); must(await sb.rpc("reg_set_bank", { p: v || null })); },
  async payDetail(m, t) { return must(await sb.rpc("teacher_pay_detail", { m, t })); },
  async payByAttendance(m) { return must(await sb.rpc("teacher_pay_overview", { m })); },
  async teacherPayPreview(who) { return must(await sb.rpc("teacher_pay_preview", { who })); },
  async updateMyProfile(n) { await fresh(); must(await sb.rpc("update_my_profile", { new_name: n.name, new_phone: n.phone, new_email: n.email })); },
  async saveNotifyPrefs(prefs) { await fresh(); must(await sb.from("profiles").update({ notify_prefs: prefs }).eq("id", me.id)); },
  async requestPrivacy(kind) { await fresh(); must(await sb.rpc("request_privacy", { kind_in: kind })); },
  async myDataExport() { await fresh(); return must(await sb.rpc("my_data_export")); },
  async payNote(id, note) { must(await sb.from("registry_students").update({ whatsapp_note: note }).eq("id", id)); },
  async financeAccess() {
    const list = must(await sb.rpc("finance_access_list"));
    const urls = await signed("avatars", list.map((p) => p.avatar_path).filter(Boolean));
    return list.map((p) => ({ ...p, avatar_url: p.avatar_path ? urls[p.avatar_path] || null : null }));
  },
  async setAccessLevel(target, level) { await fresh(); must(await sb.rpc("set_access_level", { target, level })); },
  async auditLog(before) {
    let q = sb.from("registry_audit").select("*").order("at", { ascending: false }).limit(200);
    if (before) q = q.lt("at", before);
    return must(await q);
  },
  async setFinanceAccess(target, allow) { await fresh(); must(await sb.rpc("set_finance_access", { target, allow })); },

  async financeData() {
    const [students, cm, pc, fees, payments] = await Promise.all([
      sb.from("profiles").select("id, display_name, username, active").eq("role", "student").order("display_name").then(must),
      sb.from("course_members").select("course_id, user_id").then(must),
      sb.from("parent_children").select("parent_id, child_id").then(must),
      sb.from("student_fees").select("*").then(must),
      sb.from("payments").select("*").order("paid_on", { ascending: false }).limit(5000).then(must),
    ]);
    return { students: students.map((s) => ({ ...s, course_ids: cm.filter((m) => m.user_id === s.id).map((m) => m.course_id) })), parent_links: pc, fees, payments };
  },
  async saveFee(student_id, f) { must(await sb.from("student_fees").upsert({ student_id, monthly_fee: f.monthly_fee, note: f.note || null, updated_at: new Date().toISOString() })); },
  async addPayment(p) { must(await sb.from("payments").insert({ ...p, created_by: me.id })); },
  async deletePayment(id) { must(await sb.from("payments").delete().eq("id", id)); },
  async userLangs(ids) { const d = must(await sb.from("profiles").select("id, lang").in("id", ids)); return Object.fromEntries(d.map((x) => [x.id, x.lang])); },

  // ---------- Admin ----------
  async adminUsers() { return (await fn("list")).users; },
  async adminCreate(u) { return fn("create", u); },
  async adminUpdate(u) { return fn("update", u); },
  async adminReset(id, password) { return fn("reset_password", { id, password }); },
  async adminDelete(id) { return fn("delete", { id }); },
  async importCourseStudents(course_id) { return (await fn("import_course_students", { course_id })).students; },
  async adminInvite(id) { return (await fn("invite", { id })).token; },
  async adminImportTeachers() { return (await fn("import_teachers")).teachers; },
  async redeemInvite(token, password) {
    const { data, error } = await sb.functions.invoke("admin-users", { body: { action: "redeem_invite", token, password } });
    if (error) { let msg = error.message; try { const b = await error.context.json(); msg = b.error || msg; } catch (e) { /* keine Details */ } throw new Error(msg); }
    if (data?.error) throw new Error(data.error);
    await sb.auth.signOut().catch(() => {}); me = null;
    return this.signIn(data.username, password);
  },
  async saveCourse(c) { must(await sb.from("courses").upsert(c)); },
  async deleteCourse(id) { must(await sb.from("courses").delete().eq("id", id)); },
  async stats() { return must(await sb.rpc("school_stats")); },
  // ---------- Bücher (Übungen aus "Deutsch in Dakhla") – Server ab Version 38 ----------
  async myCards() { return must(await sb.rpc("my_cards")) || []; },
  // ---------- Codes promo ----------
  async promoClaim(name, lang) { return must(await sb.rpc("promo_claim", { p_name: name, p_lang: lang })); },
  async seatInfo() { return must(await sb.rpc("seat_info")); },
  async seatTake(name, n) { return must(await sb.rpc("seat_take", { p_name: name, p_seat: Number(n) })); },
  async seatWait(name, phone) { return must(await sb.rpc("seat_wait", { p_name: name, p_phone: phone })); },
  async promoSend(code, phone) { return must(await sb.rpc("promo_send", { p_code: code, p_phone: phone || null })); },
  async promoPublic(code) { return must(await sb.rpc("promo_public", { c: code })); },
  async promoCampaigns() { return must(await sb.rpc("promo_campaigns")) || []; },
  async promoCampaignSave(c) { await fresh(); return must(await sb.rpc("promo_campaign_save", { c })); },
  async promoGenerate(cid, n, note) { await fresh(); return must(await sb.rpc("promo_generate", { cid, n, note: note || null })) || []; },
  async promoIssue(cid, note) { await fresh(); return must(await sb.rpc("promo_issue", { cid, note: note || null })); },
  async promoCodes(cid) { return must(await sb.rpc("promo_codes", { cid })) || []; },
  async promoDisable(id) { await fresh(); must(await sb.rpc("promo_disable", { cid: id })); },
  async promoCheck(code, studentId) { return must(await sb.rpc("promo_check", { c: code, s: studentId || null })); },
  async promoCheckout(studentId, code, storyOk, ins) { await fresh(); return must(await sb.rpc("promo_checkout", { s: studentId, c: code, story_ok: !!storyOk, ins: ins || null, meth: "cash" })); },
  async myGifts() { return must(await sb.rpc("my_gifts")) || []; },
  async myBook() { return must(await sb.rpc("my_book")) || {}; },
  async saveMyBook(data) { must(await sb.rpc("save_my_book", { d: data })); return true; },
  async sendBookWrite(w) { return must(await sb.rpc("send_book_write", { w })); },
  async myBookWrites() { return must(await sb.rpc("my_book_writes")) || []; },
  async courseBook(cid) { return must(await sb.rpc("course_book", { cid })) || []; },
  async courseBookWrites(cid) { return must(await sb.rpc("course_book_writes", { cid })) || []; },
  async answerBookWrite(id, feedback, ok) { return must(await sb.rpc("answer_book_write", { wid: id, fb: feedback, good: ok })); },
};
