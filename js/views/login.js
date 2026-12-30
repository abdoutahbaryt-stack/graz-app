// Login-Bereich: Lehrkräfte oder Eltern/Schüler, Benutzername + Passwort
import { esc, icon, toast, errMsg } from "../ui.js";
import { LANGS, lang } from "../i18n.js";

function langSwitch() {
  return `<div class="lang-switch" role="group" aria-label="Language">${LANGS.map(([k, n]) => `<button type="button" class="${lang() === k ? "on" : ""}" data-act="lang" data-lang="${k}">${esc(n)}</button>`).join("")}</div>`;
}


// Eigene Illustration: Lagune von Dakhla am Tag (mit Kite – Dakhla ist berühmt dafür)
function hero() {
  return `<div class="login-hero" aria-hidden="true"><svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="lh-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc6ea"/><stop offset=".5" stop-color="#bfe0f4"/><stop offset=".85" stop-color="#e7f3fa"/><stop offset="1" stop-color="#fbeedb"/></linearGradient>
      <radialGradient id="lh-sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe2a8"/><stop offset=".35" stop-color="#f6c278" stop-opacity=".9"/><stop offset="1" stop-color="#f6c278" stop-opacity="0"/></radialGradient>
      <linearGradient id="lh-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6cc2dc"/><stop offset="1" stop-color="#2c8db4"/></linearGradient>
      <linearGradient id="lh-sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e3be"/><stop offset="1" stop-color="#e2c48f"/></linearGradient>
    </defs>
    <rect width="1200" height="600" fill="url(#lh-sky)"/>
    <g fill="#fff" opacity="0"><circle cx="120" cy="70" r="1.6"/><circle cx="260" cy="40" r="1.2"/><circle cx="420" cy="95" r="1.4"/><circle cx="610" cy="52" r="1.1"/><circle cx="980" cy="80" r="1.5"/><circle cx="1110" cy="38" r="1.2"/><circle cx="760" cy="120" r="1"/></g>
    <circle cx="860" cy="210" r="170" fill="url(#lh-sun)" opacity=".7"/>
    <circle cx="860" cy="210" r="40" fill="#fff4d6"/>
    <path d="M0 392 C 160 360 300 372 430 386 C 560 400 700 380 860 384 C 1000 388 1100 376 1200 382 V 420 H 0 Z" fill="#dcc29a" opacity=".7"/>
    <rect y="398" width="1200" height="202" fill="url(#lh-sea)"/>
    <g fill="#ffffff" opacity=".55"><rect x="770" y="410" width="120" height="3" rx="1.5"/><rect x="740" y="428" width="180" height="2.5" rx="1.2"/><rect x="790" y="448" width="90" height="2" rx="1"/><rect x="720" y="470" width="220" height="2" rx="1" opacity=".6"/><rect x="800" y="496" width="70" height="2" rx="1" opacity=".7"/></g>
    <g fill="#fff" opacity=".12"><rect x="80" y="450" width="160" height="2" rx="1"/><rect x="300" y="520" width="220" height="2" rx="1"/><rect x="980" y="540" width="160" height="2" rx="1"/></g>
    <path d="M0 520 C 140 470 300 470 420 500 C 520 525 600 560 720 600 H 0 Z" fill="url(#lh-sand)"/>
    <path d="M0 560 C 120 530 260 532 380 556 C 450 570 500 585 540 600 H 0 Z" fill="#e9cf9f" opacity=".8"/>
    <g transform="translate(330 150)"><path d="M0 40 C 30 -6 110 -10 150 30 C 120 18 40 18 0 40 Z" fill="#c8242b"/><path d="M0 40 C 40 18 120 18 150 30" stroke="#8f1a1f" stroke-width="2" fill="none"/>
      <path d="M4 40 L 118 300 M146 32 L 122 300" stroke="#1b2b45" stroke-opacity=".35" stroke-width="1"/>
      <g transform="translate(116 296)" fill="#0b1830"><circle cx="6" cy="-14" r="4"/><path d="M2 -10 l8 0 l-2 12 l-6 0 z"/><rect x="-8" y="3" width="30" height="3" rx="1.5"/></g></g>
  </svg></div>`;
}

export function html(ctx) {
  const { t, S, CONFIG, DEMO } = ctx;
  const who = S.ui.loginAs || null;
  return `
  <div class="login">${hero()}
    <div class="login-card">
      ${langSwitch()}
      <img class="login-logo" src="assets/logo-wide.jpg" alt="${esc(CONFIG.SCHOOL_NAME)}">
      <p class="login-city">${esc(CONFIG.SCHOOL_CITY)}</p>
      ${!who ? `
        <h1>${esc(t("login_title"))}</h1>
        <div class="who-grid">
          <button type="button" class="who navy" data-act="pick" data-who="staff">${icon("book", 30)}<b>${esc(t("login_staff"))}</b><small>${esc(t("login_staff_hint"))}</small></button>
          <button type="button" class="who red" data-act="pick" data-who="family">${icon("users", 30)}<b>${esc(t("login_family"))}</b><small>${esc(t("login_family_hint"))}</small></button>
        </div>
        <p class="login-note">${icon("lock", 16)} ${esc(t("login_private"))}</p>
      ` : `
        <button type="button" class="link-btn" data-act="pick" data-who="">${icon("back", 18, "flip")} ${esc(t("back"))}</button>
        <h1>${esc(who === "staff" ? t("login_staff") : t("login_family"))}</h1>
        <form data-form="signin" class="stack" autocomplete="on">
          <label for="li-user">${esc(t("username"))}<input id="li-user" data-p name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>
          <label for="li-pass">${esc(t("password"))}<input id="li-pass" type="password" name="password" autocomplete="current-password" required></label>
          <button class="btn big ${who === "staff" ? "" : "red"}" type="submit">${esc(t("sign_in"))}</button>
        </form>
        <p class="login-note">${esc(t("login_forgot"))}</p>
        ${DEMO ? `<div class="demo-box"><b>${esc(t("demo_title"))}</b><p>${esc(t("demo_hint"))}</p><div class="row wrap">${(who === "staff" ? [["abdou", "role_admin"], ["sara", "role_teacher"], ["rezeption", "role_reception"]] : [["eltern", "role_parent"], ["adam", "role_student"]]).map(([u, r]) => `<button type="button" class="chip" data-act="demo" data-user="${u}">${esc(t(r))}: ${u}</button>`).join("")}</div></div>` : ""}
      `}
    </div>
    <p class="login-foot">${CONFIG.CONTACT_PHONES.map((p) => `<span dir="ltr">${esc(p)}</span>`).join(" · ")} · <a href="#privacy">${esc(t("privacy"))}</a></p>
  </div>`;
}

// Einladungslink: eigenes Passwort festlegen
export function inviteHtml(ctx) {
  const { t, S, CONFIG } = ctx;
  return `
  <div class="login">${hero()}<div class="login-card">
    ${langSwitch()}
    <img class="login-logo" src="assets/logo-wide.jpg" alt="${esc(CONFIG.SCHOOL_NAME)}">
    <h1>${esc(t("invite_title"))}</h1>
    <p class="muted">${esc(t("invite_hint"))}</p>
    <form data-form="redeem" class="stack">
      <label for="iv-1">${esc(t("pw_new"))}<input id="iv-1" type="password" autocomplete="new-password" minlength="8" required></label>
      <label for="iv-2">${esc(t("pw_repeat"))}<input id="iv-2" type="password" autocomplete="new-password" minlength="8" required></label>
      <small class="muted">${esc(t("invite_pw_rule"))}</small>
      <button class="btn big" type="submit">${esc(t("invite_go"))}</button>
    </form>
    ${S.me ? `<p class="login-note">${esc(t("invite_signed_in", { n: S.me.display_name }))}</p>` : ""}
    <button class="link-btn" type="button" data-act="inviteCancel">${esc(t("bk_back"))}</button>
  </div></div>`;
}

export function changePasswordHtml(ctx) {
  const { t, S } = ctx;
  return `
  <div class="login">${hero()}<div class="login-card">
    ${langSwitch()}
    <img class="login-logo" src="assets/logo-wide.jpg" alt="">
    <h1>${esc(t("pw_new_title"))}</h1>
    <p class="muted">${esc(t("pw_new_hint"))}</p>
    <form data-form="newpw" class="stack">
      <label for="np-1">${esc(t("pw_new"))}<input id="np-1" type="password" autocomplete="new-password" minlength="8" required></label>
      <label for="np-2">${esc(t("pw_repeat"))}<input id="np-2" type="password" autocomplete="new-password" minlength="8" required></label>
      <button class="btn big" type="submit">${esc(t("save"))}</button>
    </form>
    <button type="button" class="link-btn" data-act="logout">${icon("logout", 18)} ${esc(t("logout"))} (${esc(S.me.display_name)})</button>
  </div></div>`;
}

// Einmalige Datenschutz-Zustimmung nach dem ersten Login
export function consentHtml(ctx) {
  const { t, S } = ctx; const role = S.me.role; const family = role === "parent" || role === "student";
  return `
  <div class="login">${hero()}<div class="login-card">
    ${langSwitch()}
    <img class="login-logo" src="assets/logo-wide.jpg" alt="">
    <h1>${esc(t("consent_title"))}</h1>
    <p class="muted">${esc(t("consent_intro"))}</p>
    <form data-form="consent" class="stack">
      <label class="inline consent" for="cs-privacy"><input type="checkbox" id="cs-privacy" required> <span>${esc(t("consent_privacy"))} <a href="#privacy">${esc(t("privacy"))}</a></span></label>
      ${family ? `<label class="inline consent" for="cs-photo"><input type="checkbox" id="cs-photo"> <span>${esc(t(role === "parent" ? "consent_photo_parent" : "consent_photo_student"))}</span></label>
      <p class="muted small">${esc(t("consent_photo_hint"))}</p>` : ""}
      <button class="btn big" type="submit">${esc(t("continue"))}</button>
    </form>
    <button type="button" class="link-btn" data-act="logout">${icon("logout", 18)} ${esc(t("logout"))}</button>
  </div></div>`;
}

export const actions = {
  inviteCancel(ctx) { ctx.S.inviteToken = null; ctx.render(); },
  async consent(ctx, f) {
    if (!f.querySelector("#cs-privacy").checked) return;
    await ctx.act(() => ctx.api.saveConsent(!!f.querySelector("#cs-photo")?.checked), ctx.t("saved"));
    await ctx.afterLogin(ctx.S.me);
  },
  pick(ctx, el) { ctx.S.ui.loginAs = el.dataset.who || null; ctx.render(); },
  async signin(ctx, f) {
    const u = f.querySelector("#li-user").value, p = f.querySelector("#li-pass").value;
    try {
      const me = await ctx.api.signIn(u, p);
      if (!me) throw new Error("Invalid login credentials");
      const want = ctx.S.ui.loginAs; const staff = ["admin", "teacher"].includes(me.role);
      if ((want === "staff" && !staff) || (want === "family" && staff)) toast(ctx.t("login_wrong_area"));
      await ctx.afterLogin(me);
    } catch (e) { toast(errMsg(e), "bad"); f.querySelector("#li-pass").value = ""; }
  },
  async demo(ctx, el) {
    const me = await ctx.api.signIn(el.dataset.user, "demo1234"); await ctx.afterLogin(me);
  },
  async redeem(ctx, f) {
    const a = f.querySelector("#iv-1").value, b = f.querySelector("#iv-2").value;
    if (a.length < 8) { toast(ctx.t("err_weak_password"), "bad"); return; }
    if (a !== b) { toast(ctx.t("pw_mismatch"), "bad"); return; }
    try {
      const me = await ctx.api.redeemInvite(ctx.S.inviteToken, a);
      ctx.S.inviteToken = null; ctx.S.me = null; ctx.S.data = {}; ctx.S.ui = {};
      toast(ctx.t("invite_done", { u: me.username }), "ok");
      await ctx.afterLogin(me);
    } catch (e) { toast(/invite_invalid/.test(e.message) ? ctx.t("invite_invalid") : errMsg(e), "bad"); }
  },
  async newpw(ctx, f) {
    const a = f.querySelector("#np-1").value, b = f.querySelector("#np-2").value;
    if (a.length < 8) { toast(ctx.t("err_weak_password"), "bad"); return; }
    if (a !== b) { toast(ctx.t("pw_mismatch"), "bad"); return; }
    await ctx.act(() => ctx.api.changePassword(a), ctx.t("saved"));
    await ctx.afterLogin(ctx.S.me);
  },
};
