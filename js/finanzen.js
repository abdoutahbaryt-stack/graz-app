// Finanzen als eigene Seite (finanzen.html) – nur für den Besitzer. Nutzt dieselbe Anmeldung wie die App.
import { CONFIG, DEMO } from "./config.js";
import { t, lang, setLang, isRTL } from "./i18n.js";
import { $, $$, esc, icon, toast, errMsg } from "./ui.js";
import * as Finance from "./views/finance.js";

const api = DEMO ? (await import("./api-demo.js")).api : (await import("./api-supabase.js")).api;
const appUrl = DEMO ? "demo.html" : "./";

const S = { me: null, route: "finance", courses: [], data: {}, ui: {}, booting: true };
const courseName = (id) => (id ? S.courses.find((c) => c.id === id)?.name || "–" : t("all_courses"));

async function load(key, fn) {
  try { S.data[key] = await fn(); } catch (e) { console.warn(key, e); S.data[key] = S.data[key] ?? null; toast(errMsg(e), "bad"); }
  render();
  return S.data[key];
}
async function act(fn, okMsg) {
  try { const r = await fn(); if (okMsg) toast(okMsg, "ok"); return r; }
  catch (e) { console.warn(e); toast(errMsg(e), "bad"); throw e; }
}
const ctx = { S, api, t, render: () => render(), load, act, courseName, CONFIG, DEMO };

// ---------- Darstellung (Eingaben bleiben beim Neuzeichnen erhalten) ----------
let raf = 0;
function render() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; paint(); }); }
function paint() {
  const root = $("#root");
  const keep = {}; $$("[data-p]", root).forEach((el) => { keep[el.id] = { v: el.value }; });
  const a = document.activeElement; const fid = a && a.id && root.contains(a) ? a.id : null;
  const sel = fid && typeof a.selectionStart === "number" ? [a.selectionStart, a.selectionEnd] : null;
  root.innerHTML = shell();
  Object.entries(keep).forEach(([id, v]) => { const el = document.getElementById(id); if (el && el.hasAttribute("data-p")) el.value = v.v; });
  if (fid) { const el = document.getElementById(fid); if (el) { el.focus({ preventScroll: true }); if (sel && el.setSelectionRange) try { el.setSelectionRange(sel[0], sel[1]); } catch (e) { /* nicht unterstützt */ } } }
}
function shell() {
  if (S.booting) return `<div class="boot"><img src="assets/logo-wide.jpg" alt="${esc(CONFIG.SCHOOL_NAME)}"></div>`;
  return `
  ${DEMO ? `<div class="demo-bar">${esc(t("demo_bar"))}</div>` : ""}
  <header class="topbar">
    <a href="${appUrl}" class="brand" aria-label="${esc(CONFIG.SCHOOL_NAME)}"><img src="assets/logo-wide.jpg" alt=""><span><b>Graz</b><small>Language Center</small></span></a>
    <div class="top-actions">
      <a class="btn ghost" href="${appUrl}">${icon("home", 18)} ${esc(t("back"))}</a>
      ${!DEMO ? `<a class="icon-btn" href="tabelle.html" title="Schul-Tabelle" aria-label="Schul-Tabelle">${icon("chart", 22)}</a>` : ""}
      <button class="icon-btn" data-act="logout" title="${esc(t("logout"))}" aria-label="${esc(t("logout"))}">${icon("logout", 22)}</button>
    </div>
  </header>
  <main id="view" class="view view-finance">${Finance.html(ctx)}</main>`;
}

// ---------- Ereignisse ----------
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-act]"); if (!el) return;
  const name = el.dataset.act;
  if (name === "logout") { e.preventDefault(); await api.signOut(); location.replace(appUrl); return; }
  const fn = Finance.actions[name]; if (fn) { e.preventDefault(); await fn(ctx, el, e); }
});
document.addEventListener("submit", async (e) => {
  const f = e.target.closest("[data-form]"); if (!f) return; e.preventDefault();
  const fn = Finance.actions[f.dataset.form]; if (!fn) return;
  const btn = f.querySelector("[type=submit]"); if (btn) btn.disabled = true;
  try { await fn(ctx, f, e); } catch (err) { /* Meldung wurde schon gezeigt */ } finally { if (btn && btn.isConnected) btn.disabled = false; }
});
document.addEventListener("change", async (e) => {
  const el = e.target.closest("[data-change]"); if (!el) return;
  const fn = Finance.actions[el.dataset.change]; if (fn) await fn(ctx, el, e);
});

function applyLang() { document.documentElement.lang = lang(); document.documentElement.dir = isRTL() ? "rtl" : "ltr"; document.title = `${t("finance")} · ${CONFIG.SCHOOL_NAME}`; }
function applyTheme() { let th = "light"; try { th = localStorage.getItem("glc-theme") || "light"; } catch (e) { /* egal */ } document.documentElement.dataset.theme = th; }

// ---------- Start: ohne gültige Anmeldung zurück zur App (dort einloggen, danach geht es hierher zurück) ----------
(async function boot() {
  applyTheme(); applyLang();
  try {
    const me = await api.session();
    if (!me || me.must_change_password || !me.consent_at) { location.replace(appUrl + "#finance"); return; }
    S.me = me; if (me.lang && me.lang !== lang()) { setLang(me.lang); applyLang(); }
    try { S.courses = await api.courses(); } catch (e) { console.warn(e); }
    S.booting = false;
    if (me.can_finance) Finance.enter(ctx); else render();
  } catch (e) { S.booting = false; toast(errMsg(e), "bad"); render(); }
})();
