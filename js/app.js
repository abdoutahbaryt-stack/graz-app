// Haupt-Steuerung: Login, Navigation, Darstellung
import { CONFIG, DEMO } from "./config.js";
import { t, tIn, lang, setLang, isRTL } from "./i18n.js";
import { $, $$, esc, icon, toast, errMsg } from "./ui.js";
import * as Login from "./views/login.js";
import * as Feed from "./views/feed.js";
import * as School from "./views/school.js";
import * as Messages from "./views/messages.js";
import * as Learn from "./views/learn.js";
import * as Profile from "./views/profile.js";
import * as Admin from "./views/admin.js";
import * as Teach from "./views/teach.js";
import * as Privacy from "./views/privacy.js";
import * as Pay from "./views/pay.js";
import * as Desk from "./views/desk.js";
import * as Placement from "./views/placement.js";
import * as Workbook from "./views/workbook.js";
import * as Me from "./views/me.js";
import * as Campaign from "./views/campaign.js";
import * as Anmeldung from "./views/anmeldung.js";
import * as Planes from "./views/planes.js";
import * as Month from "./views/month.js";
import * as Calls from "./views/calls.js";
import * as More from "./views/more.js";
import * as DTest from "./views/dtest.js";

const api = DEMO ? (await import("./api-demo.js")).api : (await import("./api-supabase.js")).api;

const S = { me: null, route: "feed", courses: [], myCourses: [], names: {}, data: {}, ui: {}, unread: 0, booting: true };
const VIEWS = { desk: Desk, pay: Pay, feed: Feed, learn: Learn, school: School, messages: Messages, profile: Profile, admin: Admin, teach: Teach, privacy: Privacy, placement: Placement, book: Workbook, me: Me, month: Month, calls: Calls, home: Teach, students: Teach, more: More, dtest: DTest };
// Eltern/Schüler: 5 Reiter. Lehrkräfte + Schulleitung zusätzlich „Meine Kurse“ (Lehrer-Bereich).
// Neu (Abdou, 02.12.): wenige Reiter, der Rest unter „Mehr“. [Seite, Symbol, Text]
const tabs = () => S.me?.role === "teacher"
  ? [["home", "check", "tk_tab_today"], ["students", "users", "tk_tab_students"], ["teach", "school", "tk_tab_groups"], ["more", "plus", "more"]]
  : isAdmin()
    ? [[S.me.is_owner ? "month" : "home", "home", "tk_tab_today"], ...(hasPay() ? [["desk", "wallet", "tk_tab_kasse"]] : []), ...(S.me.is_owner ? [["pay", "users", "tk_tab_teachers"]] : []), ["teach", "school", "tk_tab_groups"], ["more", "plus", "more"]]
  : S.me?.role === "reception"
    ? [...(hasPay() ? [["calls", "phone", "tk_tab_today"], ["desk", "wallet", "tk_tab_kasse"]] : [["school", "school"]]), ["more", "plus", "more"]]
    : S.me?.role === "parent"
      ? [["me", "home"], ["school", "school"], ["messages", "chat"], ["learn", "learn"], ["profile", "user"]]
      : [["me", "home"], ...(hasGerman() ? [["book", "book"]] : []), ["learn", "learn"], ["school", "school"], ["messages", "chat"], ["profile", "user"]];

// Startseite je Rolle (die Neuigkeiten-Seite ist nicht mehr verlinkt – Abdou, 23.12.)
const homeOf = () => ["student", "parent"].includes(S.me?.role) ? "me" : S.me?.role === "teacher" ? "home" : S.me?.is_owner ? "month" : S.me?.role === "reception" && hasPay() ? "calls" : isAdmin() ? "home" : S.me ? "school" : "feed";
const isStaff = () => !!S.me && ["admin", "teacher"].includes(S.me.role);
// Das Buch „Deutsch in Dakhla" gibt es nur für Schüler einer Deutsch-Gruppe
const hasGerman = () => S.courses.some((c) => S.myCourses.includes(c.id) && /deutsch|german|allemand|ألمان/i.test(`${c.language || ""} ${c.name || ""}`));
const isAdmin = () => !!S.me && S.me.role === "admin";
const hasPay = () => !!S.me && (S.me.can_finance || S.me.can_registry);
const name = (id) => (id && S.names[id]?.display_name) || (id === S.me?.id ? S.me.display_name : "…");
const roleOf = (id) => S.names[id]?.role || (id === S.me?.id ? S.me.role : null);
const courseName = (id) => (id ? S.courses.find((c) => c.id === id)?.name || "–" : t("all_courses"));
const visibleCourses = () => (isAdmin() || (isStaff() && !S.myCourses.length) ? S.courses : S.courses.filter((c) => S.myCourses.includes(c.id)));

let pendingNames = new Set(), nameTimer = null;
function ensureNames(ids) {
  ids.forEach((id) => { if (id && !S.names[id] && id !== S.me?.id) pendingNames.add(id); });
  if (!pendingNames.size || nameTimer) return;
  nameTimer = setTimeout(async () => {
    const list = [...pendingNames]; pendingNames = new Set(); nameTimer = null;
    try { Object.assign(S.names, await api.names(list)); render(); } catch (e) { console.warn(e); }
  }, 30);
}

async function load(key, fn) {
  try { S.data[key] = await fn(); } catch (e) { console.warn(key, e); S.data[key] = S.data[key] ?? null; toast(errMsg(e), "bad"); }
  render();
  return S.data[key];
}
async function act(fn, okMsg) {
  try { const r = await fn(); if (okMsg) toast(okMsg, "ok"); return r; }
  catch (e) { console.warn(e); toast(errMsg(e), "bad"); throw e; }
}

const pic = (id) => (id && id === S.me?.id ? S.me.avatar_url : S.names[id]?.avatar_url) || null;
const ctx = { hasPay, tIn, S, api, t, pic, render: () => render(), load, act, go, name, roleOf, courseName, visibleCourses, isStaff, isAdmin, ensureNames, refreshUnread, CONFIG, DEMO };

// ---------- Darstellung mit Erhalt von Eingaben ----------
let raf = 0;
function render() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; paint(); }); }
function paint() {
  const root = $("#root");
  const files = $$("input[type=file]", root).filter((el) => el.id && el.files?.length);
  const segs = $$(".seg", root).map((el) => el.scrollLeft); const details = $$("details", root).map((el) => el.open);
  const keep = {}; $$("[data-p]", root).filter((el) => el.type !== "file").forEach((el) => { keep[el.id] = el.type === "checkbox" || el.type === "radio" ? { c: el.checked } : { v: el.value }; });
  const a = document.activeElement; const fid = a && a.id && root.contains(a) ? a.id : null;
  const sel = fid && typeof a.selectionStart === "number" ? [a.selectionStart, a.selectionEnd] : null;
  const scroll = {}; $$("[data-scroll]", root).forEach((el) => (scroll[el.dataset.scroll] = { top: el.scrollTop, bottom: el.scrollHeight - el.scrollTop - el.clientHeight < 60 }));

  root.innerHTML = shell();
  files.forEach((old) => { const now = document.getElementById(old.id); if (now) now.replaceWith(old); });
  $$(".seg", root).forEach((el, i) => {
    if (segs[i]) el.scrollLeft = segs[i];
    if (S.segClicked) { const b = el.querySelector("button.on"); if (b) { const r = b.getBoundingClientRect(), e = el.getBoundingClientRect(); if (r.left < e.left) el.scrollLeft -= e.left - r.left + 8; else if (r.right > e.right) el.scrollLeft += r.right - e.right + 8; } }
  });
  S.segClicked = false;
  const openNow = $$("details", root); if (openNow.length === details.length) openNow.forEach((el, i) => { if (details[i]) el.open = true; });

  Object.entries(keep).forEach(([id, v]) => { const el = document.getElementById(id); if (!el || !el.hasAttribute("data-p")) return; if ("c" in v) el.checked = v.c; else el.value = v.v; });
  if (fid) { const el = document.getElementById(fid); if (el) { el.focus({ preventScroll: true }); if (sel && el.setSelectionRange) try { el.setSelectionRange(sel[0], sel[1]); } catch (e) { /* nicht unterstützt */ } } }
  $$("[data-scroll]", root).forEach((el) => { const s = scroll[el.dataset.scroll]; if (!s || s.bottom) el.scrollTop = el.scrollHeight; else el.scrollTop = s.top; });
}

function shell() {
  if (S.bootError) return `<div class="boot"><img src="assets/logo-wide.jpg" alt=""><p>${esc(t("err_offline"))}</p><button class="btn" onclick="location.reload()">${esc(t("try_again"))}</button></div>`;
  if (S.booting) return `<div class="boot"><img src="assets/logo-wide.jpg" alt="${esc(CONFIG.SCHOOL_NAME)}"></div>`;
  if (S.inviteToken) return Login.inviteHtml(ctx);
  if (S.route === "privacy") return Privacy.html(ctx);
  // Öffentliche Kampagnen-Seite (#k/CODE): ohne Anmeldung, auch für angemeldete Personen gleich
  if (S.route === "campaign") return Campaign.html(ctx);
  // Öffentliche Anmeldung mit Flugzeugen (#anmeldung): QR + Instagram-Bio, ohne Konto
  if (S.route === "anmeldung") return Anmeldung.html(ctx);
  if (!S.me) return Login.html(ctx);
  if (S.me.must_change_password) return Login.changePasswordHtml(ctx);
  if (!S.me.consent_at) return Login.consentHtml(ctx);
  const V = VIEWS[S.route] || Feed;
  const full = S.route === "learn" && (S.ui.game || S.ui.exam || S.ui.bookRun);
  if (full) return `<div class="game-shell">${Learn.html(ctx)}</div>`;
  return `
  ${DEMO && !S.viewingAs ? `<div class="demo-bar">${esc(t("demo_bar"))}</div>` : ""}
  ${S.viewingAs ? `<div class="va-bar">👁 ${esc(t("va_bar", { n: S.me.display_name }))}<button data-act="viewBack">↩ ${esc(t("va_back"))}</button></div>` : ""}
  <header class="topbar">
    <a href="#${homeOf()}" class="brand" aria-label="${esc(CONFIG.SCHOOL_NAME)}"><img src="assets/logo-wide.jpg" alt=""><span><b>Graz</b><small>Language Center</small></span></a>
    <div class="top-actions">
      ${hasPay() && S.me.role !== "reception" ? `<a class="icon-btn ${S.route === "pay" ? "on" : ""}" href="#pay" title="${esc(t("pay"))}" aria-label="${esc(t("pay"))}">${icon("wallet", 22)}${S.payBadge || S.leadBadge ? `<span class="dot-badge">${(S.payBadge || 0) + (S.leadBadge || 0) > 99 ? "99+" : (S.payBadge || 0) + (S.leadBadge || 0)}</span>` : ""}</a>` : ""}
      ${isAdmin() ? `<a class="icon-btn ${S.route === "admin" ? "on" : ""}" href="#admin" title="${esc(t("admin"))}" aria-label="${esc(t("admin"))}">${icon("shield", 22)}</a>` : ""}
      <a class="icon-btn" href="#messages" aria-label="${esc(t("messages"))}">${icon("chat", 22)}${S.unread ? `<span class="dot-badge">${S.unread > 9 ? "9+" : S.unread}</span>` : ""}</a>
    </div>
  </header>
  <main id="view" class="view view-${S.route}">${V.html(ctx)}</main>
  <nav class="tabbar" aria-label="Navigation">
    ${tabs().map(([r, ic, lk]) => `<a href="#${r}" class="${S.route === r ? "on" : ""}" ${S.route === r ? 'aria-current="page"' : ""}>${icon(ic, 24)}<span>${esc(t(lk || r))}</span>${r === "messages" && S.unread ? `<i class="nb">${S.unread > 9 ? "9+" : S.unread}</i>` : ""}</a>`).join("")}
  </nav>`;
}

// ---------- Navigation ----------
function go(r) { if (location.hash !== "#" + r) location.hash = r; else route(); }
function route() {
  let r = (location.hash || (["student", "parent"].includes(S.me?.role) ? "#me" : S.me?.role === "teacher" ? "#home" : S.me?.is_owner ? "#month" : S.me?.role === "reception" && hasPay() ? "#calls" : "#" + homeOf())).slice(1);
  // Einladungslink (#invite=…): Link sofort aus der Adresszeile entfernen, Seite "Passwort festlegen" zeigen
  if (r.startsWith("invite=")) { S.inviteToken = r.slice(7); setLang("ar"); applyLang(); history.replaceState(null, "", location.pathname + location.search + "#feed"); r = "feed"; }
  // Finanzen sind jetzt eine eigene Seite (finanzen.html); alte Links #finance leiten dorthin weiter
  if (r === "finance" && S.me?.can_finance && !S.me.must_change_password && S.me.consent_at) { location.replace(DEMO ? "finanzen.html?demo" : "finanzen.html"); return; }
  // Link aus der Morgen-Info: #absent öffnet Büro → Abwesend
  // Ein QR für alle Tüten der Blutspende: #blut → öffentliche Seite ohne Anmeldung
  if (r === "blut") {
    const changed = S.route !== "campaign"; S.route = "campaign"; setLang("ar"); applyLang();
    if (changed) { window.scrollTo(0, 0); Campaign.enter(ctx); }
    render(); return;
  }
  // Codes promo und Flugzeuge wurden entfernt (Abdou, 02.12.): alte Links führen weiter
  if (r === "promo" || r === "planes") { history.replaceState(null, "", location.pathname + location.search + "#desk"); r = "desk"; }
  if (r === "anmeldung") { location.replace("kontakt.html"); return; }
  if (r === "anmeldung-alt") {
    const changed = S.route !== "anmeldung"; S.route = "anmeldung";
    try { if (!localStorage.getItem("glc-lang")) setLang("ar"); } catch (e) { /* ohne Speicher */ }
    applyLang(); if (changed) { window.scrollTo(0, 0); Anmeldung.enter(ctx); }
    render(); return;
  }
  if (r === "book" && S.me?.role === "student" && S.courses.length && !hasGerman()) r = "me";
  if (r === "absent") { S.ui.payTab = "absent"; S.data.absent = null; history.replaceState(null, "", location.pathname + location.search + "#pay"); r = "pay"; }
  if (!VIEWS[r] || (r === "admin" && !isAdmin()) || ((r === "teach" || r === "home" || r === "students") && !isStaff()) || ((r === "pay" || r === "desk" || r === "calls") && !hasPay()) || (r === "month" && !S.me?.is_owner)) r = homeOf();
  if (r === "feed" && S.me && !S.inviteToken) r = homeOf();   // Neuigkeiten entfernt: alte Links führen zur Startseite
  // Rezeption startet direkt im Arbeitsplatz
  if (r === "feed" && !S.deskShown && S.me?.role === "reception" && hasPay()) r = "calls";
  if (S.me) S.deskShown = true;
  const changed = r !== S.route; S.route = r;
  if (changed) { S.ui.game = null; window.scrollTo(0, 0); }
  if (S.me && !S.me.must_change_password && S.me.consent_at) VIEWS[r].enter?.(ctx);
  render();
}
addEventListener("hashchange", route);

// ---------- Ereignisse ----------
function handler(el) {
  const V = S.inviteToken ? Login : S.route === "privacy" ? Privacy : S.route === "campaign" ? Campaign : S.route === "anmeldung" ? Anmeldung : !S.me || S.me.must_change_password || !S.me.consent_at ? Login : (VIEWS[S.route] || Feed);
  return { V, name: el.dataset.act || el.dataset.form || el.dataset.change };
}
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-act]"); if (!el) return;
  if (el.closest(".seg")) S.segClicked = true;
  const { V, name } = handler(el);
  if (name === "compose") { e.preventDefault(); S.ui.composer = true; go("feed"); Feed.enter?.(ctx); render(); return; }
  if (name === "lang") { e.preventDefault(); await changeLang(el.dataset.lang); return; }
  if (name === "theme") { e.preventDefault(); try { localStorage.setItem("glc-theme", el.dataset.k); } catch (err) { /* egal */ } applyTheme(el.dataset.k); render(); return; }
  if (name === "viewAs" || name === "viewBack") { e.preventDefault(); if (name === "viewAs") api.viewAs(el.dataset.id); else api.viewBack(); location.hash = name === "viewAs" ? "teach" : "admin"; location.reload(); return; }
  if (name === "logout") { e.preventDefault(); try { await ctx.disablePush?.(); } catch (err) { /* Abmelden geht trotzdem */ } await api.signOut(); location.hash = ""; location.reload(); return; }
  const fn = V.actions?.[name] || Learn.actions?.[name];
  if (fn) { e.preventDefault(); await fn(ctx, el, e); }
});
document.addEventListener("submit", async (e) => {
  const f = e.target.closest("[data-form]"); if (!f) return; e.preventDefault();
  const { V, name } = handler(f); const fn = V.actions?.[name]; if (!fn) return;
  const btn = f.querySelector("[type=submit]"); if (btn) btn.disabled = true;
  try { await fn(ctx, f, e); } catch (err) { /* Meldung wurde schon gezeigt */ } finally { if (btn && btn.isConnected) btn.disabled = false; }
});
document.addEventListener("input", async (e) => {
  const el = e.target.closest("[data-input]"); if (!el) return;
  const { V } = handler(el); const fn = V.actions?.[el.dataset.input]; if (fn) await fn(ctx, el, e);
});
document.addEventListener("change", async (e) => {
  const el = e.target.closest("[data-change]"); if (!el) return;
  if (el.dataset.change === "lang") { await changeLang(el.value); return; }
  const { V, name } = handler(el); const fn = V.actions?.[name]; if (fn) await fn(ctx, el, e);
});

async function changeLang(l) {
  setLang(l); applyLang(); if (S.me) { S.me.lang = l; api.setLang(l).catch(() => {}); }
  render();
}
// Darstellung: Standard hell, wählbar dunkel oder automatisch (wie Handy)
function getTheme() { try { return localStorage.getItem("glc-theme") || "light"; } catch (e) { return "light"; } }
function applyTheme(th = getTheme()) { document.documentElement.dataset.theme = th; }
ctx.getTheme = getTheme;
function applyLang() { document.documentElement.lang = lang(); document.documentElement.dir = isRTL() ? "rtl" : "ltr"; document.title = `${CONFIG.SCHOOL_NAME} · ${t("app_sub")}`; }

// ---------- Ungelesene Nachrichten + Echtzeit ----------
let unsub = null;
async function refreshUnread() {
  if (hasPay() && api.payOverdueCount) api.payOverdueCount().then((n) => { S.payBadge = n; render(); }).catch(() => {});
  if (hasPay() && api.newLeadCount) api.newLeadCount().then((n) => { S.leadBadge = n; render(); }).catch(() => {});
  try { const cs = await api.conversations(); S.data.convs = cs; S.unread = cs.reduce((s, c) => s + (c.unread || 0), 0); render(); } catch (e) { /* still */ }
}
function startRealtime() {
  unsub?.();
  unsub = api.subscribe((m) => {
    if (m.sender_id === S.me?.id) return;
    if (S.route === "messages" && S.ui.conv === m.conversation_id) Messages.onIncoming?.(ctx, m);
    else toast(t("new_message"));
    refreshUnread();
  });
}

// ---------- Push-Benachrichtigungen ----------
const pushSupported = () => !DEMO && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && location.protocol === "https:";
function b64(s) { const p = "=".repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, (c) => c.charCodeAt(0)); }
async function setupPush(c, ask) {
  if (!pushSupported()) return "unsupported";
  if (ask && Notification.permission === "default") await Notification.requestPermission();
  if (Notification.permission !== "granted") return Notification.permission === "denied" ? "denied" : "off";
  try {
    const reg = await navigator.serviceWorker.ready;
    const key = CONFIG.VAPID_PUBLIC_KEY || await api.vapidPublic?.();
    if (!key) return "unsupported";
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
    await api.pushSubscribe(sub); return "on";
  } catch (e) { console.warn("push", e); return "off"; }
}
ctx.pushStatus = async () => {
  if (DEMO) return "demo"; if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && (await reg.pushManager.getSubscription());
  return Notification.permission === "granted" && sub ? "on" : "off";
};
ctx.enablePush = () => setupPush(ctx, true);
ctx.disablePush = async () => { const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && (await reg.pushManager.getSubscription()); if (sub) { await api.pushUnsubscribe(sub.endpoint); await sub.unsubscribe(); } return "off"; };

// ---------- Start ----------
export async function afterLogin(me) {
  S.me = me; if (me.lang && me.lang !== lang()) { setLang(me.lang); applyLang(); }
  S.names[me.id] = { id: me.id, display_name: me.display_name, role: me.role, avatar_url: me.avatar_url || null };
  try { [S.courses, S.myCourses] = await Promise.all([api.courses(), api.myCourseIds()]); } catch (e) { console.warn(e); }
  if (!me.must_change_password && me.consent_at) { startRealtime(); refreshUnread(); setupPush(ctx, false); }
  route();
}
ctx.afterLogin = afterLogin;
ctx.reloadCourses = async () => { [S.courses, S.myCourses] = await Promise.all([api.courses(), api.myCourseIds()]); render(); };

(async function boot() {
  applyTheme(); applyLang();
  try { const me = await api.session(); S.viewingAs = api.viewingAs?.() || null; S.booting = false; if (me) await afterLogin(me); else route(); }
  catch (e) { console.warn(e); S.booting = false; S.bootError = true; render(); }
  if (!DEMO && "serviceWorker" in navigator && location.protocol === "https:") {
    const hadController = !!navigator.serviceWorker.controller; let reloaded = false;
    // Neue Version erst laden, wenn gerade niemand etwas eintippt oder eine Übung macht
    const idle = () => !S.inviteToken && !S.ui.game && !S.ui.exam && !S.ui.bookRun && !S.ui.composer && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
    const reloadWhenIdle = () => { if (reloaded) return; if (idle()) { reloaded = true; location.reload(); } else setTimeout(reloadWhenIdle, 5000); };
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController) reloadWhenIdle(); });
    navigator.serviceWorker.register("./sw.js").then((reg) => reg.update()).catch(() => {});
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {}); });
  }
})();
