// Öffentliche Anmeldung mit Flugzeugen (#anmeldung): QR + Instagram-Bio, ohne Konto.
// Jede Gruppe mit „✈️ in der Anmeldung zeigen“ ist ein Flugzeug. Platz wählen → Name + WhatsApp → 5 Tage reserviert.
// Bestätigen: an der Rezeption zahlen oder überweisen und den Beleg per WhatsApp schicken. Namen sieht nur das Büro.
import { FLAG } from "../flags.js";
import { esc, icon, toast } from "../ui.js";
import { lang, setLang, LANGS } from "../i18n.js";
import { daysLabel } from "./school.js";
import { CONFIG } from "../config.js";

const ES = `<svg viewBox="0 0 750 500" aria-hidden="true"><rect width="750" height="500" fill="#c60b1e"/><rect y="125" width="750" height="250" fill="#ffc400"/></svg>`;
const keyOf = (c) => { const x = `${c.language || ""} ${c.name || ""}`; return /deutsch|german|allemand|ألمان/i.test(x) ? "de" : /engl|anglais|إنجليز/i.test(x) ? "en" : /fran|french|فرنس/i.test(x) ? "fr" : /espa|span|إسبان/i.test(x) ? "es" : "other"; };
const LANG4 = [["en", "English"], ["de", "Deutsch"], ["fr", "Français"], ["es", "Español"]];
const FL = { en: FLAG.en, de: FLAG.de, fr: FLAG.fr, es: ES };
const flagOf = (c) => { const x = `${c.language || ""} ${c.name || ""}`; return /deutsch|german|allemand|ألمان/i.test(x) ? FLAG.de : /engl|anglais|إنجليز/i.test(x) ? FLAG.en : /fran|french|فرنس/i.test(x) ? FLAG.fr : /espa|span|إسبان/i.test(x) ? ES : "✈️"; };
const lbl = (n) => Math.ceil(n / 4) + "ABCD"[(n - 1) % 4];
const LS = "glc-anmeldung";
const st = { lang: null, time: null, who: null, plane: null, sel: null, busy: false };
// Morgen (vor 14 Uhr) oder Abend; ohne Uhrzeit: in beiden Listen
const timeOf = (c) => { const h = Number((String(c.time_range || "").match(/(\d{1,2})[:.h]/) || [])[1]); return Number.isFinite(h) ? (h < 14 ? "am" : "pm") : "any"; };
function mem() { try { return JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch (e) { return {}; } }
function remember(o) { try { localStorage.setItem(LS, JSON.stringify({ ...mem(), ...o })); } catch (e) { /* ohne Speicher */ } }

export function enter(ctx) {
  st.lang = null; st.time = null; st.who = null; st.plane = null; st.sel = null;
  ctx.load("regPlanes", () => ctx.api.regPlanes());
  ctx.load("regBank", () => ctx.api.regBank().catch(() => null));
}

function planeCard(ctx, c) {
  const { t } = ctx; const left = c.seats - c.taken.length; const full = left <= 0;
  return `<button class="an-pc ${full ? "full" : ""}" data-act="anPlane" data-id="${esc(c.id)}" ${full ? "disabled" : ""}>
    <span class="an-flag">${flagOf(c)}</span>
    <span class="an-pt"><b dir="auto">${esc(c.name)}</b>
      <small dir="auto">${esc([daysLabel(c.days), c.time_range].filter(Boolean).join(" · "))}</small>
      <span class="an-bar"><i style="width:${Math.round(c.taken.length / c.seats * 100)}%"></i></span>
      <small class="an-left">${full ? esc(t("an_full")) : left <= 3 ? "🔥 " + esc(t("an_left_few", { n: left })) : esc(t("an_left", { n: left, t: c.seats }))}</small></span>
    <span class="an-go">✈️</span></button>`;
}
function seatMap(c) {
  const taken = new Set(c.taken); let rows = "";
  for (let r = 0; r < Math.ceil(c.seats / 4); r++) {
    const cell = (n) => n > c.seats ? `<span class="sp-seat none"></span>`
      : taken.has(n) ? `<span class="sp-seat taken"><b>👤</b><small>${lbl(n)}</small></span>`
      : st.sel === n ? `<button class="sp-seat sel" data-act="anSeat" data-n="${n}" aria-pressed="true"><b>✓</b><small>${lbl(n)}</small></button>`
      : `<button class="sp-seat free" data-act="anSeat" data-n="${n}" aria-label="${lbl(n)}"><b>+</b><small>${lbl(n)}</small></button>`;
    const b = r * 4; rows += `<div class="sp-row">${cell(b + 1)}${cell(b + 2)}<i class="sp-aisle">${r + 1}</i>${cell(b + 3)}${cell(b + 4)}</div>`;
  }
  return `<div class="sp-plane" dir="ltr"><div class="sp-front">✈︎ FRONT</div>${rows}</div>`;
}
const waNumber = () => String((CONFIG.CONTACT_PHONES || [])[0] || "").replace(/\D/g, "");

const backBtn = (t, a) => `<button class="link-btn" data-act="${a}">${icon("back", 16, "flip")} ${esc(t("back"))}</button>`;
function doneHtml(ctx, m) {
  const { t, S } = ctx; const bank = S.data.regBank;
  const msg = t("an_wa_msg", { n: m.name, c: m.course, s: m.label });
  return `<div class="an-done">
    <div class="an-big">🎉</div>
    <h2>${esc(t("an_ok", { s: m.label }))}</h2>
    <p class="an-sub" dir="auto">${esc(m.course)} · ${esc(t("an_until", { d: (m.until || "").split("-").reverse().join("/") }))}</p>
    <p class="an-call">💬 ${esc(t("an_we_call"))}</p>
    <h3>${esc(t("an_confirm"))}</h3>
    <div class="an-opt"><b>🏫 ${esc(t("an_pay_school"))}</b><small>${esc(t("an_pay_school_sub"))}</small></div>
    <div class="an-opt"><b>🏦 ${esc(t("an_pay_bank"))}</b>
      ${bank ? `<code dir="ltr" id="an-rib">${esc(bank)}</code><button class="btn ghost sm" data-act="anCopyRib">${esc(t("an_copy"))}</button>` : `<small>${esc(t("an_bank_ask"))}</small>`}
      <a class="btn sm an-wa" href="https://wa.me/${waNumber()}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">💬 ${esc(t("an_send_receipt"))}</a></div>
    <button class="link-btn small" data-act="anAgain">${esc(t("an_again"))}</button>
  </div>`;
}

export function html(ctx) {
  const { t, S } = ctx; const planes = S.data.regPlanes; const m = mem();
  const langs = `<div class="an-langs">${LANGS.map(([k, n]) => `<button class="chip ${lang() === k ? "on" : ""}" data-act="anLang" data-k="${k}">${esc(n)}</button>`).join("")}</div>`;
  const head = `<header class="an-hd"><img src="assets/logo-wide.jpg" alt="Graz Language Center">${langs}<h1>✈️ ${esc(t("an_title"))}</h1><p>${esc(t("an_sub"))}</p></header>`;
  let body;
  if (m.label && !st.plane) body = doneHtml(ctx, m);
  else if (!planes) body = `<div class="skeleton row-sk"></div><div class="skeleton row-sk"></div>`;
  else if (!st.lang) body = `<h2 class="an-q">${esc(t("an_q_lang"))}</h2><div class="an-langbig">${LANG4.map(([k, n]) => {
      const g = planes.filter((c) => keyOf(c) === k); const free = g.reduce((a, c) => a + Math.max(0, c.seats - c.taken.length), 0);
      return `<button class="an-lb" data-act="anPickLang" data-k="${k}"><span class="an-flag">${FL[k]}</span><b>${n}</b><small>${g.length ? esc(t("an_free_n", { f: free })) : esc(t("an_soon"))}</small></button>`; }).join("")}</div>`;
  else if (!st.time) body = `${backBtn(t, "anBackLang")}<h2 class="an-q">${esc(t("an_q_time"))}</h2><div class="an-langbig">
      <button class="an-lb" data-act="anPickTime" data-k="am"><span class="an-emo">☀️</span><b>${esc(t("an_am"))}</b><small>${esc(t("an_am_sub"))}</small></button>
      <button class="an-lb" data-act="anPickTime" data-k="pm"><span class="an-emo">🌙</span><b>${esc(t("an_pm"))}</b><small>${esc(t("an_pm_sub"))}</small></button></div>
      <p class="an-flex">🤝 ${esc(t("an_flex"))}</p>`;
  else if (!st.who) body = `${backBtn(t, "anBackTime")}<h2 class="an-q">${esc(t("an_q_who"))}</h2><div class="an-langbig">
      <button class="an-lb" data-act="anPickWho" data-k="me"><span class="an-emo">🙋</span><b>${esc(t("an_me"))}</b><small>${esc(t("an_me_sub"))}</small></button>
      <button class="an-lb" data-act="anPickWho" data-k="kid"><span class="an-emo">🧒</span><b>${esc(t("an_kid"))}</b><small>${esc(t("an_kid_sub"))}</small></button></div>`;
  else if (!st.plane) {
    const g = planes.filter((c) => keyOf(c) === st.lang && (timeOf(c) === st.time || timeOf(c) === "any") && !!c.kid === (st.who === "kid"));
    const lname = (LANG4.find((x) => x[0] === st.lang) || [])[1] || "";
    body = `${backBtn(t, "anBackWho")}<h2 class="an-q">${esc(t("an_q_class"))}</h2>
      ${g.length ? `<div class="an-list">${g.map((c) => planeCard(ctx, c)).join("")}</div>` : `<div class="card an-soon"><b>✈️ ${esc(t("an_soon_h"))}</b><p>${esc(t("an_soon_p"))}</p><a class="btn an-wa" href="https://wa.me/${waNumber()}?text=${encodeURIComponent(t("an_soon_wa", { l: lname + " · " + t(st.time === "am" ? "an_am" : "an_pm") + " · " + t(st.who === "kid" ? "an_kid" : "an_me") }))}" target="_blank" rel="noopener">💬 WhatsApp</a></div>`}`;
  }
  else {
    const c = planes.find((x) => x.id === st.plane);
    if (!c) { st.plane = null; return html(ctx); }
    body = `${backBtn(t, "anBack")}
      <div class="an-mini"><span class="an-flag">${flagOf(c)}</span><span><b dir="auto">${esc(c.name)}</b><small dir="auto">${esc([daysLabel(c.days), c.time_range].filter(Boolean).join(" · "))}</small></span><small class="an-left">${esc(t("an_left", { n: c.seats - c.taken.length, t: c.seats }))}</small></div>
      ${seatMap(c)}
      ${st.sel ? `<form class="an-form" data-form="anTake">
          <b>${esc(t("an_seat", { s: lbl(st.sel) }))}</b>
          <label for="an-name">${esc(t("an_name"))}<input id="an-name" data-p class="cp-inp" required minlength="2" maxlength="80" autocomplete="name"></label>
          <label for="an-phone">${esc(t("an_phone"))}<input id="an-phone" data-p class="cp-inp" type="tel" inputmode="tel" required maxlength="30" autocomplete="tel" dir="ltr" placeholder="06 …"></label>
          <small class="muted">🔒 ${esc(t("an_privacy"))}</small>
          <button class="cp-btn green" type="submit" ${st.busy ? "disabled" : ""}>${esc(t("an_take", { s: lbl(st.sel) }))}</button>
        </form>` : `<p class="sp-tap">👆 ${esc(t("an_tap"))}</p>`}`;
  }
  return `<div class="an">${head}<main class="an-body">${body}</main>
    <footer class="cp-foot"><a href="#privacy">${esc(t("privacy"))}</a></footer></div>`;
}

export const actions = {
  anLang(ctx, el) { setLang(el.dataset.k); document.documentElement.lang = el.dataset.k; document.documentElement.dir = el.dataset.k === "ar" ? "rtl" : "ltr"; ctx.render(); },
  anPickLang(ctx, el) { st.lang = el.dataset.k; st.time = null; st.who = null; st.plane = null; window.scrollTo(0, 0); ctx.render(); },
  anBackLang(ctx) { st.lang = null; ctx.render(); },
  anPickTime(ctx, el) { st.time = el.dataset.k; window.scrollTo(0, 0); ctx.render(); },
  anBackTime(ctx) { st.time = null; ctx.render(); },
  anPickWho(ctx, el) { st.who = el.dataset.k; window.scrollTo(0, 0); ctx.render(); },
  anBackWho(ctx) { st.who = null; ctx.render(); },
  anPlane(ctx, el) { st.plane = el.dataset.id; st.sel = null; window.scrollTo(0, 0); ctx.render(); },
  anBack(ctx) { st.plane = null; st.sel = null; ctx.render(); },
  anSeat(ctx, el) { st.sel = Number(el.dataset.n); ctx.render(); setTimeout(() => document.getElementById("an-name")?.focus(), 50); },
  async anTake(ctx, f) {
    const name = f.querySelector("#an-name").value.trim(); const phone = f.querySelector("#an-phone").value.trim();
    if (name.length < 2 || phone.replace(/\D/g, "").length < 8) { toast(ctx.t("err_input"), "bad"); return; }
    st.busy = true; ctx.render();
    try {
      const r = await ctx.api.regTake(st.plane, st.sel, name, phone);
      remember({ name, label: r.label, until: r.until, course: r.course }); st.plane = null; st.sel = null; window.scrollTo(0, 0);
    } catch (e) {
      const m = String(e?.message || "");
      toast(ctx.t(/seat_taken|seats_full/.test(m) ? "an_taken" : /already/.test(m) ? "an_already" : /busy/.test(m) ? "err_busy" : "err_input"), "bad"); st.sel = null;
    }
    st.busy = false; ctx.load("regPlanes", () => ctx.api.regPlanes());
  },
  async anCopyRib(ctx) { const v = ctx.S.data.regBank || ""; try { await navigator.clipboard.writeText(v); toast(ctx.t("cp_copied"), "ok"); } catch (e) { toast(v); } },
  anAgain(ctx) { try { localStorage.removeItem(LS); } catch (e) { /* ohne Speicher */ } st.lang = null; st.time = null; st.who = null; st.plane = null; st.sel = null; window.scrollTo(0, 0); ctx.render(); },
};
