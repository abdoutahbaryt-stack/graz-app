// Profil: eigene Daten, Sprache, Passwort ändern, Abmelden
import { esc, icon, avatar, rolePill, toast, cropSquare } from "../ui.js";
import { LANGS, lang } from "../i18n.js";
import { parseDays } from "./school.js";
import { ANIMALS, HATS, EYES, NECKS, COLORS, AV_DEFAULT, isAv, parseAv, avCode, avSvg } from "../avatar-art.js";
import { unlocks } from "../learn-stages.js";

export function enter(ctx) {
  ctx.load("progress", () => ctx.api.progress());
  if (ctx.S.me.role === "student") ctx.load("leaderboard", () => ctx.api.leaderboard());
  if (["student", "parent"].includes(ctx.S.me.role) && ctx.api.myPayments) ctx.load("myPay", () => ctx.api.myPayments());
  if (ctx.isAdmin() && ctx.api.stats) ctx.load("profileStats", () => ctx.api.stats());
  ctx.pushStatus().then((st) => { ctx.S.ui.pushState = st; ctx.render(); }).catch(() => {});
}

// Familien: eigener Zahlungsstand aus der Schul-Tabelle (ohne interne Notizen)
function myPayCard(ctx) {
  const { t, S } = ctx; const list = S.data.myPay;
  if (!["student", "parent"].includes(S.me.role) || !list || !list.length) return "";
  const dmy = (iso) => iso ? iso.slice(8, 10) + "." + iso.slice(5, 7) + "." + iso.slice(0, 4) : "–";
  const today = new Date().toISOString().slice(0, 10);
  return `<section class="card stack my-pay"><h3>${icon("wallet", 18)} ${esc(t("mp_title"))}</h3>
    ${list.map((x) => { const days = x.next_payday ? Math.round((new Date(x.next_payday) - new Date(today)) / 864e5) : null;
      const st = !x.active ? ["outline", t("pay_inactive")] : days == null ? ["outline", "–"] : days < 0 ? ["red", t("mp_overdue", { d: dmy(x.next_payday) })] : days <= 3 ? ["gold", t("mp_due", { d: dmy(x.next_payday) })] : ["green", t("pay_paid_until", { d: dmy(x.next_payday) })];
      return `<div class="mp-item">
        <div class="row spread"><span><b>${esc(x.name)}</b><br><small class="muted">${esc(x.course || "–")}${x.monthly_fee ? " · " + esc(String(Math.round(x.monthly_fee))) + " DH / " + esc(t("pay_month")) : ""}</small></span><span class="pill ${st[0]}">${esc(st[1])}</span></div>
        ${x.payments?.length ? `<div class="mp-list">${x.payments.slice(0, 6).map((p) => `<span><span dir="ltr">${esc(dmy(p.paid_on))}</span><b dir="ltr">${esc(String(Math.round(p.amount)))} DH</b></span>`).join("")}</div>` : ""}
      </div>`; }).join("")}
    <small class="muted">${esc(t("mp_hint"))}</small></section>`;
}

// Die Zahlen oben passen sich der Rolle an
function statsBar(ctx, p, myCourses) {
  const { t, S } = ctx; const cell = (v, l) => `<div><b>${v}</b><small>${esc(l)}</small></div>`; const role = S.me.role;
  if (role === "reception") return "";
  if (role === "admin") { const s = S.data.profileStats; return `<div class="profile-stats">${cell(s?.students ?? "–", t("app_students"))}${cell(s?.teachers ?? "–", t("role_teacher_pl"))}${cell(s?.courses ?? S.courses.length, t("courses"))}</div>`; }
  if (role === "teacher") { const idx = (new Date().getDay() + 6) % 7; const mine = S.courses.filter((c) => S.myCourses.includes(c.id) && c.active !== false); return `<div class="profile-stats">${cell(mine.length, t("courses"))}${cell(mine.filter((c) => parseDays(c.days).includes(idx)).length, t("tc_today"))}</div>`; }
  return `<div class="profile-stats">${cell(p.xp || 0, "XP")}${cell(p.streak || 0, t("streak"))}${cell(myCourses.length, t("courses"))}</div>`;
}

const NOTIFY = [["messages", "nf_messages"], ["news", "nf_news"], ["changes", "nf_changes"], ["homework", "nf_homework"], ["payments", "nf_payments"]];
function notifyPrefs(ctx) {
  const { t, S } = ctx; const prefs = S.me.notify_prefs || {};
  return `<div class="stack nf-list">${NOTIFY.map(([k, l]) => `<label class="inline" for="nf-${k}"><input type="checkbox" id="nf-${k}" data-k="${k}" data-change="notifyPref" ${prefs[k] === false ? "" : "checked"}> ${esc(t(l))}</label>`).join("")}</div>`;
}

function dataCard(ctx) {
  const { t, S } = ctx; const me = S.me;
  return `<section class="card">
    <h2>${icon("user", 20)} ${esc(t("my_data"))}</h2>
    <form class="stack" data-form="myData">
      <label for="md-name">${esc(t("full_name"))}<input id="md-name" data-p maxlength="80" required value="${esc(me.display_name)}" ${me.role === "teacher" ? "readonly" : ""}></label>
      ${me.role === "teacher" ? `<small class="muted">${esc(t("my_name_locked"))}</small>` : ""}
      <label for="md-phone">${esc(t("pay_phone"))}<input id="md-phone" data-p type="tel" inputmode="tel" maxlength="25" dir="ltr" value="${esc(me.phone || "")}"></label>
      <label for="md-mail">${esc(t("email"))}<input id="md-mail" data-p type="email" maxlength="120" dir="ltr" value="${esc(me.contact_email || "")}"></label>
      <button class="btn" type="submit">${esc(t("save"))}</button>
    </form>
  </section>`;
}


// Avatar-Baukasten: ein Bildschirm, Tabs für Tier / Farbe / Kopf / Augen / Hals. Kinder nur Tiere, keine Fotos.
const AV_TABS = [["animal", ANIMALS], ["bg", null], ["hat", HATS], ["eyes", EYES], ["neck", NECKS]];
const LOCKS = { crown: "av_lock_crown", grad: "av_lock_grad", medal: "av_lock_medal" };
function avBuilder(ctx) {
  const { t, S } = ctx; const c = S.ui.av; const tab = S.ui.avTab || "animal";
  const un = unlocks(S.data.progress, S.data.leaderboard, S.me.id);
  const opts = AV_TABS.find((x) => x[0] === tab)[1];
  return `<section class="card av-build">
    <div class="av-big ${S.ui.avPop ? "pop" : ""}">${avSvg(c)}</div>
    <div class="av-tabs">${AV_TABS.map(([k]) => `<button class="${tab === k ? "on" : ""}" data-act="avTab" data-k="${k}">${esc(t("av_t_" + k))}</button>`).join("")}</div>
    <div class="av-strip">${tab === "bg"
      ? COLORS.map((x) => `<button class="av-opt color ${c.bg === x ? "on" : ""}" data-act="avSet" data-g="bg" data-k="${x}" style="background:${x}" aria-label="${esc(t("av_t_bg"))}"></button>`).join("")
      : Object.entries(opts).map(([k, it]) => { const locked = it.lock && !un[k]; return `<button class="av-opt ${c[tab] === k ? "on" : ""} ${locked ? "lock" : ""}" data-act="avSet" data-g="${tab}" data-k="${k}" title="${esc(t(locked ? LOCKS[k] : it.n))}" aria-label="${esc(t(locked ? LOCKS[k] : it.n))}">${locked ? `<span class="lk">${icon("lock", 16)}</span>` : ""}${tab === "animal" ? avSvg({ ...c, animal: k }, true) : k === "none" ? `<small>${esc(t("av_none"))}</small>` : avSvg({ ...c, [tab]: k })}</button>`; }).join("")}</div>
    ${tab !== "animal" && tab !== "bg" ? `<small class="muted av-lockhint">${Object.keys(opts).filter((k) => opts[k].lock).map((k) => `${un[k] ? icon("check", 12) : icon("lock", 12)} ${esc(t(LOCKS[k]))}`).join(" · ")}</small>` : ""}
    <div class="row wrap"><button class="btn red" data-act="avSave">${icon("check", 18)} ${esc(t("av_save"))}</button><button class="btn ghost" data-act="avDice">🎲 ${esc(t("av_dice"))}</button><button class="btn ghost" data-act="avClose">${esc(t("cancel"))}</button></div>
  </section>`;
}

export function html(ctx) {
  const { t, S, courseName, CONFIG, DEMO } = ctx; const me = S.me; const p = S.data.progress || {};
  const myCourses = ctx.isStaff() ? [] : S.myCourses; const kid = !!p.kid;
  return `
  <div class="page profile">
    <div class="profile-head">
      <div class="pp-wrap">
        ${avatar(me.display_name, me.role, 92, me.avatar_url)}
        ${kid ? `<button class="pp-cam" data-act="avOpen" aria-label="${esc(t("av_title"))}">${icon("edit", 18)}</button>` : `<label class="pp-cam" for="pp-file" title="${esc(t("change_photo"))}" aria-label="${esc(t("change_photo"))}">${icon("image", 18)}<input id="pp-file" type="file" accept="image/*" data-change="avatarPick" hidden></label>`}
      </div>
      <div class="grow">
        <h1>${esc(me.display_name)}</h1>
        <div class="row wrap">${rolePill(me.role)}<span class="muted" dir="ltr">@${esc(me.username || "")}</span></div>
        <div class="row wrap">${kid ? "" : `<label class="link-btn" for="pp-file">${esc(me.avatar_url && !isAv(me.avatar_url) ? t("change_photo") : t("add_profile_photo"))}</label>`}${me.role !== "parent" ? `<button class="link-btn" data-act="avOpen">🐾 ${esc(t("av_animal"))}</button>` : ""}${me.avatar_url ? `<button class="link-btn muted" data-act="avatarRemove">${esc(t("remove"))}</button>` : ""}</div>
      </div>
    </div>
    ${S.ui.av ? avBuilder(ctx) : ""}
    ${statsBar(ctx, p, myCourses)}
    ${myPayCard(ctx)}
    ${myCourses.length ? `<div class="row wrap">${myCourses.map((c) => `<span class="pill outline">${esc(courseName(c))}</span>`).join("")}</div>` : ""}

    <section class="card">
      <h2>${icon("globe", 20)} ${esc(t("language"))}</h2>
      <div class="lang-switch wide">${LANGS.map(([k, n]) => `<button type="button" class="${lang() === k ? "on" : ""}" data-act="lang" data-lang="${k}">${esc(n)}</button>`).join("")}</div>
    </section>

    <section class="card">
      <h2>${icon("image", 20)} ${esc(t("appearance"))}</h2>
      <div class="theme-switch">${[["light", "theme_light"], ["dark", "theme_dark"], ["auto", "theme_auto"]].map(([k, l]) => `<button type="button" class="${ctx.getTheme() === k ? "on" : ""}" data-act="theme" data-k="${k}"><span class="sw ${k}"></span>${esc(t(l))}</button>`).join("")}</div>
    </section>

    <section class="card">
      <h2>${icon("bell", 20)} ${esc(t("notifications"))}</h2>
      ${(() => { const st = S.ui.pushState || "…";
        if (st === "on") return `<p class="row">${icon("check", 18)} <b>${esc(t("push_on"))}</b></p>${notifyPrefs(ctx)}<button class="btn ghost" data-act="pushOff">${esc(t("push_disable"))}</button>`;
        if (st === "off") return `<p class="muted small">${esc(t("push_hint"))}</p><button class="btn red" data-act="pushOn">${icon("bell", 18)} ${esc(t("push_enable"))}</button>`;
        if (st === "denied") return `<p class="muted small">${esc(t("push_denied"))}</p>`;
        if (st === "demo") return `<p class="muted small">${esc(t("push_demo"))}</p>`;
        if (st === "unsupported") return `<p class="muted small">${esc(t("push_unsupported"))}</p>`;
        return `<p class="muted small">…</p>`; })()}
    </section>

    ${["parent", "student"].includes(me.role) ? `
    <section class="card">
      <h2>${icon("image", 20)} ${esc(t("photo_consent"))}</h2>
      <label class="inline" for="pf-photo"><input type="checkbox" id="pf-photo" data-change="photoConsent" ${me.photo_consent ? "checked" : ""}> ${esc(t(me.role === "parent" ? "consent_photo_parent" : "consent_photo_student"))}</label>
    </section>` : ""}
    ${me.role === "student" ? `
    <section class="card stack">
      <h2>${icon("trophy", 20)} ${esc(t("pf_board"))}</h2>
      <label class="inline" for="pf-hide"><input type="checkbox" id="pf-hide" data-k="lb_private" data-change="boardPref" ${p.lb_private ? "checked" : ""}> ${esc(t("pf_board_hide"))}</label>
      <label class="inline" for="pf-insta"><input type="checkbox" id="pf-insta" data-k="insta_ok" data-change="boardPref" ${p.insta_ok ? "checked" : ""}> ${esc(t(kid ? "pf_insta_kid" : "pf_insta"))}</label>
    </section>` : ""}

    ${dataCard(ctx)}

    <section class="card">
      <h2>${icon("key", 20)} ${esc(t("change_password"))}</h2>
      <form class="stack" data-form="pw">
        <label for="pw-0">${esc(t("pw_current"))}<input id="pw-0" data-p type="password" autocomplete="current-password" required></label>
        <label for="pw-1">${esc(t("pw_new"))}<input id="pw-1" data-p type="password" autocomplete="new-password" minlength="8" required></label>
        <label for="pw-2">${esc(t("pw_repeat"))}<input id="pw-2" data-p type="password" autocomplete="new-password" minlength="8" required></label>
        <small class="muted">${esc(t("pw_rule"))}</small>
        <button class="btn" type="submit">${esc(t("save"))}</button>
      </form>
    </section>

    <section class="card">
      <h2>${icon("phone", 20)} ${esc(t("contact"))}</h2>
      ${CONFIG.CONTACT_PHONES.map((ph) => { const d = ph.replace(/\D/g, ""); return `<div class="row wrap spread contact-row"><b dir="ltr" class="select">${esc(ph)}</b><span class="row"><a class="btn ghost sm" href="tel:+${esc(d)}">${icon("phone", 15)} ${esc(t("pay_call"))}</a><a class="btn ghost sm" href="https://wa.me/${esc(d)}" target="_blank" rel="noopener">${icon("chat", 15)} WhatsApp</a></span></div>`; }).join("")}
      ${CONFIG.CONTACT_ADDRESS ? `<p class="small">${esc(CONFIG.CONTACT_ADDRESS)}</p>` : ""}
      ${CONFIG.CONTACT_EMAIL ? `<p class="small"><a href="mailto:${esc(CONFIG.CONTACT_EMAIL)}" dir="ltr">${esc(CONFIG.CONTACT_EMAIL)}</a></p>` : ""}
      ${CONFIG.OFFICE_HOURS ? `<p class="small">${esc(CONFIG.OFFICE_HOURS)}</p>` : ""}
      <p class="muted small">${esc(t("install_hint"))}</p>
    </section>

    <section class="card">
      <h2>${icon("lock", 20)} ${esc(t("privacy"))}</h2>
      <p class="muted small">${esc(t("privacy_text"))}</p>
      <div class="row wrap"><a class="link-btn" href="#privacy">${esc(t("privacy_full"))} →</a><button class="link-btn" data-act="imprintGo">${esc(t("imprint"))} →</button></div>
      <div class="row wrap privacy-acts"><button class="btn ghost sm" data-act="dataExport">${icon("download", 15)} ${esc(t("data_export"))}</button>${me.is_owner ? "" : `<button class="btn ghost danger sm" data-act="dataDelete">${esc(S.ui.armed === "privdel" ? t("data_delete_q") : t("data_delete"))}</button>`}</div>
    </section>

    ${DEMO ? `<button class="btn ghost" data-act="resetDemo">${esc(t("demo_reset"))}</button>` : ""}
    <button class="btn red big" data-act="logout">${icon("logout", 20)} ${esc(t("logout"))}</button>
  </div>`;
}

export const actions = {
  async pw(ctx, f) {
    const cur = f.querySelector("#pw-0").value, a = f.querySelector("#pw-1").value, b = f.querySelector("#pw-2").value;
    if (a.length < 8) { toast(ctx.t("err_weak_password"), "bad"); return; }
    if (a !== b) { toast(ctx.t("pw_mismatch"), "bad"); return; }
    try { await ctx.api.changePassword(a, cur); toast(ctx.t("saved"), "ok"); f.reset(); }
    catch (e) { toast(/wrong_password/.test(e.message) ? ctx.t("pw_wrong_current") : ctx.t("err_generic"), "bad"); }
  },
  async myData(ctx, f) {
    const v = (id) => f.querySelector("#" + id).value.trim(); const me = ctx.S.me; const n = { name: v("md-name"), phone: v("md-phone"), email: v("md-mail") };
    try { await ctx.api.updateMyProfile(n); } catch (e) { toast(ctx.t(/invalid_phone/.test(e.message) ? "err_phone" : /invalid_email/.test(e.message) ? "err_email" : /invalid_name/.test(e.message) ? "err_name" : "err_generic"), "bad"); return; }
    if (me.role !== "teacher") me.display_name = n.name; me.phone = n.phone || null; me.contact_email = n.email || null; toast(ctx.t("saved"), "ok"); ctx.render();
  },
  async notifyPref(ctx, el) {
    const me = ctx.S.me; const prefs = { ...(me.notify_prefs || {}), [el.dataset.k]: el.checked };
    await ctx.act(() => ctx.api.saveNotifyPrefs(prefs), ctx.t("saved")); me.notify_prefs = prefs; ctx.render();
  },
  imprintGo(ctx) { ctx.go("privacy"); setTimeout(() => document.getElementById("imprint")?.scrollIntoView(), 150); },
  async dataExport(ctx) {
    const data = await ctx.act(() => ctx.api.myDataExport()); const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })); a.download = "meine-daten.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  async dataDelete(ctx) {
    if (ctx.S.ui.armed !== "privdel") { ctx.S.ui.armed = "privdel"; ctx.render(); setTimeout(() => { if (ctx.S.ui.armed === "privdel") { ctx.S.ui.armed = null; ctx.render(); } }, 5000); return; }
    ctx.S.ui.armed = null;
    try { await ctx.api.requestPrivacy("delete"); toast(ctx.t("data_delete_sent"), "ok"); } catch (e) { toast(ctx.t(/already_requested/.test(e.message) ? "data_delete_dup" : "err_generic"), "bad"); }
    ctx.render();
  },
  async avatarPick(ctx, el) {
    const f = el.files && el.files[0]; if (!f) return;
    try { const sq = await cropSquare(f); const url = await ctx.act(() => ctx.api.uploadAvatar(sq), ctx.t("photo_saved")); ctx.S.me.avatar_url = url; ctx.S.names[ctx.S.me.id] = { ...(ctx.S.names[ctx.S.me.id] || {}), avatar_url: url }; ctx.render(); }
    catch (e) { /* Meldung kam schon */ }
  },
  avOpen(ctx) { ctx.S.ui.av = isAv(ctx.S.me.avatar_url) ? parseAv(ctx.S.me.avatar_url) : { ...AV_DEFAULT }; ctx.S.ui.avTab = "animal"; ctx.render(); },
  avClose(ctx) { ctx.S.ui.av = null; ctx.render(); },
  avTab(ctx, el) { ctx.S.ui.avTab = el.dataset.k; ctx.S.ui.avPop = false; ctx.render(); },
  avSet(ctx, el) {
    const g = el.dataset.g, k = el.dataset.k; const LOCK = { crown: "av_lock_crown", grad: "av_lock_grad", medal: "av_lock_medal" };
    if (el.classList.contains("lock")) { toast(ctx.t(LOCK[k]), "bad"); return; }
    ctx.S.ui.av = { ...ctx.S.ui.av, [g]: k }; ctx.S.ui.avPop = true; ctx.render();
  },
  avDice(ctx) {
    const un = unlocks(ctx.S.data.progress, ctx.S.data.leaderboard, ctx.S.me.id);
    const pick = (o) => { const ks = Object.keys(o).filter((k) => !o[k].lock || un[k]); return ks[Math.floor(Math.random() * ks.length)]; };
    ctx.S.ui.av = { animal: pick(ANIMALS), bg: COLORS[Math.floor(Math.random() * COLORS.length)], hat: pick(HATS), eyes: pick(EYES), neck: pick(NECKS) }; ctx.S.ui.avPop = true; ctx.render();
  },
  async avSave(ctx) {
    const code = avCode(ctx.S.ui.av);
    await ctx.act(() => ctx.api.saveAvatarCode(code), ctx.t("photo_saved"));
    ctx.S.me.avatar_url = code; ctx.S.names[ctx.S.me.id] = { ...(ctx.S.names[ctx.S.me.id] || {}), avatar_url: code }; ctx.S.ui.av = null; ctx.render();
  },
  async boardPref(ctx, el) { const k = el.dataset.k; await ctx.act(() => ctx.api.saveBoardPrefs({ [k]: el.checked }), ctx.t("saved")); ctx.S.data.progress = { ...(ctx.S.data.progress || {}), [k]: el.checked }; ctx.render(); },
  async avatarRemove(ctx) { await ctx.act(() => ctx.api.removeAvatar(), ctx.t("deleted")); ctx.S.me.avatar_url = null; if (ctx.S.names[ctx.S.me.id]) ctx.S.names[ctx.S.me.id].avatar_url = null; ctx.render(); },
  async pushOn(ctx) { ctx.S.ui.pushState = await ctx.enablePush(); ctx.render(); if (ctx.S.ui.pushState === "on") toast(ctx.t("push_on"), "ok"); },
  async pushOff(ctx) { ctx.S.ui.pushState = await ctx.disablePush(); ctx.render(); },
  async photoConsent(ctx, el) { await ctx.act(() => ctx.api.saveConsent(el.checked), ctx.t("saved")); ctx.render(); },
  resetDemo(ctx) { ctx.api.resetDemo?.(); location.reload(); },
};
