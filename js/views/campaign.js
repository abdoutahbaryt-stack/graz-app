// Öffentliche Kampagnen-Seite (#k/CODE): ohne Anmeldung, immer auf Darija (RTL).
// 1) Selfie aufnehmen oder Bild wählen, Ausschnitt anpassen, Story 1080×1920 als PNG.
// 2) Der Code dieser Tüte mit „Kopieren“. Er steht im Link selbst: derselbe QR zeigt immer denselben Code.
// Das Foto wird NUR auf dem Handy verarbeitet: kein Hochladen, kein Speichern, keine Instagram-Daten.
import { FLAG } from "../flags.js";
import { videoHtml, videoActions, afterPaintVideo, stopVideo } from "./campaign-video.js";
import { esc, icon, toast } from "../ui.js";
import { tIn } from "../i18n.js";

const W = 1080, H = 1920, PHOTO_H = 1250;
const RED = "#e30613", NAVY = "#062a55";
const st = { confetti: false, img: null, url: null, zoom: 1, ox: 0, oy: 0, cam: false, stream: null, camErr: false, busy: false };
const T = (k, v) => tIn("ar", k, v);

const LS = "glc-blut";
const LANGS = [["en", "English", "🇬🇧"], ["fr", "Français", "🇫🇷"], ["de", "Deutsch", "🇩🇪"]];
const SAVE = { en: 50, fr: 50, de: 100 };
function mem() { try { return JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch (e) { return {}; } }
function remember(o) { const m = { ...mem(), ...o }; try { localStorage.setItem(LS, JSON.stringify(m)); } catch (e) { /* ohne Speicher */ } return m; }

export function enter(ctx) {
  const m = mem(); st.step = m.code ? "code" : m.name ? "photo" : "name";
  if (m.seat) loadSeats(ctx);
}
async function loadSeats(ctx) { try { st.sp = await ctx.api.seatInfo(); } catch (e) { console.warn(e); st.sp = null; } ctx.render(); return st.sp; }

// ---------- Plätze wie im Flugzeug (Französisch-Gruppe ISPITS) ----------
const seatLbl = (n) => Math.ceil(n / 4) + "ABCD"[(n - 1) % 4];
function seatHero(sp, left) {
  return `<div class="sp-hero">
      <span class="sp-tag" dir="ltr">${FLAG.fr}Français</span>
      <h1>${esc(T("sp_h1"))} <em dir="ltr">ISPITS</em></h1>
      <div class="sp-price"><s>${sp.price}</s><b>${sp.price - sp.discount} درهم</b>${left > 0 ? `<span class="sp-left"><i class="sp-dot"></i>${esc(T("sp_left", { n: left, t: sp.seats }))}</span>` : ""}</div>
    </div>`;
}
function plane(sp, mine) {
  const taken = new Map(sp.taken.map((x) => [x.n, x.name]));
  let rows = "";
  for (let r = 0; r < Math.ceil(sp.seats / 4); r++) {
    const cell = (n) => {
      if (n > sp.seats) return `<span class="sp-seat none"></span>`;
      const l = seatLbl(n);
      if (mine === n) return `<span class="sp-seat sel"><b>${esc(T("sp_you"))}</b><small>${l}</small></span>`;
      if (taken.has(n)) return `<span class="sp-seat taken"><b>${esc(taken.get(n))}</b><small>${l}</small></span>`;
      if (st.seatSel === n) return `<button class="sp-seat sel" data-act="spPick" data-n="${n}" aria-pressed="true"><b>✓</b><small>${l}</small></button>`;
      return `<button class="sp-seat free" data-act="spPick" data-n="${n}" aria-label="${l}"><b>+</b><small>${l}</small></button>`;
    };
    const b = r * 4;
    rows += `<div class="sp-row">${cell(b + 1)}${cell(b + 2)}<i class="sp-aisle">${r + 1}</i>${cell(b + 3)}${cell(b + 4)}</div>`;
  }
  return `<div class="sp-plane" dir="ltr"><div class="sp-front">✈︎ ${esc(T("sp_front"))}</div>${rows}</div>`;
}
function seatsHtml() {
  const sp = st.sp, m = mem();
  if (!sp) return `<div class="cp-body cp-pad"><p class="cp-lead">…</p></div>`;
  const left = sp.seats - sp.taken.length, full = left <= 0;
  return `${seatHero(sp, left)}
    <div class="cp-body cp-pad sp-body">
      ${full ? `<div class="sp-full">${esc(T("sp_full", { t: sp.seats }))}</div>` : ""}
      ${plane(sp)}
      ${full ? (m.wait ? `<div class="cp-wait">✅ ${esc(T("sp_wait_ok"))}</div>`
          : `<form class="sp-wait" data-form="spWait"><h3>⏳ ${esc(T("sp_wait_h"))}</h3>
              <input id="sp-phone" data-p class="cp-inp" type="tel" inputmode="tel" maxlength="20" dir="ltr" placeholder="06 …" required>
              <button class="cp-btn navy" type="submit">${esc(T("sp_wait_btn"))}</button></form>`)
        : `<div class="sp-sticky">${st.seatSel ? `<button class="cp-btn green" data-act="spTake">${esc(T("sp_take", { s: seatLbl(st.seatSel), d: sp.discount }))}</button><p class="sp-note">🔒 ${esc(T("sp_name_note"))}</p>`
             : `<p class="sp-tap">👆 ${esc(T("sp_tap"))}</p>`}</div>`}
      <button class="link-btn" data-act="spNormal">${esc(T("sp_not_me"))}</button>
    </div>`;
}
function passHtml(m) {
  return `<div class="sp-pass">
      <div class="pt" dir="ltr"><span>BOARDING PASS</span>${FLAG.fr}</div>
      <div class="pr" dir="ltr"><div><small>FROM</small><b>DAKHLA</b></div><i>✈︎</i><div><small>TO</small><b>FRANÇAIS</b></div></div>
      <div class="pg"><div><small>${esc(T("sp_pass_name"))}</small><b>${esc((m.name || "").split(/\s+/)[0])}</b></div><div><small>${esc(T("sp_pass_seat"))}</small><b dir="ltr">${seatLbl(m.seat)}</b></div><div><small>${esc(T("sp_pass_group"))}</small><b dir="ltr">ISPITS</b></div></div>
      <div class="pcut"></div>
      <div class="pb"><div><small>${esc(T("sp_pass_code"))}</small><b class="code" id="cp-codeval" dir="ltr">${esc(m.code)}</b></div><div class="disc"><span dir="ltr">−${m.discount}</span><small>درهم</small></div></div>
    </div>
    ${m.until ? `<div class="sp-until">⏳ ${esc(T("sp_hold", { d: dmyAr(m.until) }))}</div>` : ""}
    <button class="cp-btn wa" data-act="spFriends">💬 ${esc(T("sp_friends"))}</button>`;
}

const canCam = () => !!navigator.mediaDevices?.getUserMedia;
const canShare = () => { try { return !!navigator.canShare && navigator.canShare({ files: [new File([new Blob(["x"])], "a.png", { type: "image/png" })] }); } catch (e) { return false; } };

function pickHtml() {
  return `<div class="cp-pick">
      ${canCam() && !st.camErr ? `<button class="btn big" data-act="cpCam">${icon("camera", 20)} ${esc(T("cp_cam"))}</button>`
        : `<label class="btn big" for="cp-selfie">${icon("camera", 20)} ${esc(T("cp_cam"))}</label>`}
      <label class="btn big ghost" for="cp-file">${icon("image", 20)} ${esc(T("cp_gallery"))}</label>
      <input id="cp-selfie" class="sr-only" type="file" accept="image/*" capture="user" data-change="cpFile">
      <input id="cp-file" class="sr-only" type="file" accept="image/*" data-change="cpFile">
      ${st.camErr ? `<p class="muted small">${esc(T("cp_cam_err"))}</p>` : ""}
    </div>`;
}
function maker() {
  if (st.cam) return `<div class="cp-cam">
      <video id="cp-video" autoplay playsinline muted></video>
      <div class="row cp-cam-acts"><button class="btn big" data-act="cpSnap">${icon("camera", 20)} ${esc(T("cp_snap"))}</button><button class="btn ghost" data-act="cpCamStop">${esc(T("cancel"))}</button></div>
    </div>`;
  if (!st.img) return `<div class="cp-examples">
      <span class="cp-ex-lbl">${esc(T("cp_example"))}</span>
      <div class="cp-ex-row"><canvas id="cp-ex1" width="${W}" height="${H}"></canvas><canvas id="cp-ex2" width="${W}" height="${H}"></canvas></div>
      <ul class="cp-tips"><li>📸 ${esc(T("cp_tip1"))}</li><li>☀️ ${esc(T("cp_tip2"))}</li><li>🙂 ${esc(T("cp_tip3"))}</li></ul>
    </div>${pickHtml()}`;
  return `<div class="cp-edit">
      <canvas id="cp-canvas" width="${W}" height="${H}" aria-label="${esc(T("cp_preview"))}"></canvas>
      <p class="muted small cp-drag">${esc(T("cp_drag"))}</p>
      <label class="cp-zoom" for="cp-zoom">${esc(T("cp_zoom"))}<input id="cp-zoom" type="range" min="1" max="3" step="0.01" value="${st.zoom}" data-input="cpZoom"></label>
      <div class="cp-out">
        ${canShare() ? `<button class="btn big" data-act="cpShare">${icon("send", 20)} ${esc(T("cp_share"))}</button>` : ""}
        <button class="btn big ${canShare() ? "ghost" : ""}" data-act="cpSave">${icon("download", 20)} ${esc(T("cp_save"))}</button>
      </div>
    </div>
    <details class="cp-again"><summary>${esc(T("cp_other_photo"))}</summary>${pickHtml()}</details>`;
}

const dots = (n) => `<div class="cp-steps" dir="ltr" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</div>`;
const PRICE = { en: 250, fr: 250, de: 500 };
const LNAME = { en: "الإنجليزية", fr: "الفرنسية", de: "الألمانية" };
const logoChip = `<span class="cp-logochip"><img src="assets/logo-wide.jpg" alt="Graz Language Center"></span>`;
const dmyAr = (d) => (d ? d.split("-").reverse().join("/") : "");

function stepHtml() {
  const m = mem();
  if (st.step === "video") return videoHtml();
  if (st.step === "seats") return seatsHtml();
  if (st.step === "name") return `<div class="cp-photo" style="background-image:url(assets/kampagne/blut-danke.jpg);background-position:30% 30%">${logoChip}<span class="cp-chip" dir="ltr">🩸 Small act. Big impact.</span></div>
    <form class="cp-body" data-form="cpName">
      <h1 class="cp-h1">${esc(T("cp_t1a"))} <em>${esc(T("cp_t1b"))}</em> ❤️</h1>
      <p class="cp-lead">${esc(T("cp_t1_lead"))}</p>
      <div class="cp-win">
        <h2>${T("cp_win_h")}</h2>
        ${[1, 2, 3].map((i) => `<div class="cp-st"><span class="n">${i}</span>${esc(T("cp_win_" + i))}</div>`).join("")}
      </div>
      <input id="cp-name" data-p class="cp-inp" required minlength="2" maxlength="60" autocomplete="given-name" placeholder="${esc(T("cp_name_h"))}" value="${esc(m.name || "")}">
      <button class="cp-btn navy" type="submit">${esc(T("cp_start"))} ←</button>
      <button class="cp-btn video" type="button" data-act="cpvOpen">${esc(T("cp_story_btn"))}</button>
    </form>`;
  if (st.step === "photo") return `<div class="cp-body cp-pad">${dots(1)}
      <h2 class="cp-h2">${esc(T("cp_t2", { n: m.name || "" }))} 💪</h2>
      <p class="cp-lead">${esc(T("cp_t2_lead"))}</p>
      ${maker()}
      <p class="cp-privacy">${icon("lock", 14)} ${esc(T("cp_privacy"))}</p>
      ${st.img ? (st.saved ? `<button class="cp-btn green" data-act="cpToLang">${esc(T("cp_next"))} ←</button>` : `<p class="cp-need">${esc(T("cp_need_story"))}</p>`) : ""}
    </div>`;
  if (st.step === "lang") return `<div class="cp-photo short" style="background-image:url(assets/kampagne/blut-kurs.jpg);background-position:60% 40%">${logoChip}</div>
    <div class="cp-body">${dots(2)}
      <h2 class="cp-h2">${esc(T("cp_lang_h"))}</h2>
      <p class="cp-lead">${esc(T("cp_lang_lead"))} 🎁</p>
      <div class="cp-langs">${LANGS.map(([k, n]) => `<button class="cp-lang" data-act="cpLang" data-k="${k}" dir="ltr">${FLAG[k]}<b>${n}</b><span class="cp-save" dir="rtl">−${SAVE[k]} درهم</span></button>`).join("")}</div>
    </div>`;
  // Geschenk
  const ln = m.lang || "en"; const price = PRICE[ln] || 0;
  return `<div class="cp-confetti" aria-hidden="true">${st.confetti ? confetti() : ""}</div>
    <div class="cp-photo mid" style="background-image:url(assets/kampagne/blut-geschenk.jpg);background-position:center 45%">${logoChip}</div>
    <div class="cp-body">${dots(3)}
      <p class="cp-h2">${m.seat ? esc(T("sp_ok", { n: (m.name || "").split(/\s+/)[0] })) : esc(T("cp_gift_h", { n: m.name || "" }))} 🎉</p>
      ${m.seat ? passHtml(m) : `<div class="cp-ticket">
        <div class="top"><small>${esc(T("cp_tk_top"))}</small><div class="amt">${m.discount} <span>درهم</span></div><small>${esc(T("cp_tk_for", { l: LNAME[ln] }))}</small></div>
        <div class="cut"></div>
        <div class="bot"><small>${esc(T("cp_tk_code"))}</small><div class="code" id="cp-codeval">${esc(m.code)}</div>
          <div class="price"><s>${price}</s><b>${price - m.discount} درهم</b><span>${esc(T("cp_only"))}</span></div>
          ${m.until ? `<div class="cp-until">⏳ ${esc(T("cp_valid_until", { d: dmyAr(m.until) }))}<small>${esc(T("cp_use_or_give"))}</small></div>` : ""}
        </div>
      </div>`}
      ${m.seat ? "" : m.sent ? `<div class="cp-wait">✅ ${esc(T("cp_waiting", { a: m.discount }))}</div>
        <p class="cp-lead small">${esc(T("cp_wait_hint"))}</p>`
      : `<form class="cp-wa" data-form="cpSend">
        <label for="cp-phone">${esc(T("cp_wa_q"))}</label>
        <input id="cp-phone" data-p class="cp-inp" type="tel" inputmode="tel" maxlength="20" dir="ltr" placeholder="06 …">
        <button class="cp-btn green" type="submit">✈️ ${esc(T("cp_send"))}</button>
      </form>`}
      <button class="cp-btn video" data-act="cpvOpen">🎬 ${esc(T("cpv_open"))}</button>
      ${m.seat ? "" : `<button class="cp-btn family" data-act="cpFamily">👨‍👩‍👧 ${esc(T("cp_give_family"))}</button>
      <button class="link-btn" data-act="cpCopy">${esc(T("cp_copy"))}</button>`}
      <button class="link-btn muted small" data-act="cpRestart">${esc(T("cp_restart"))}</button>
    </div>`;
}
function confetti() {
  const col = ["#e30613", "#ffcc00", "#16a34a", "#3b82f6", "#ff7ab6"];
  return Array.from({ length: 40 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${col[i % 5]};animation-delay:${(i % 10) * 0.12}s;animation-duration:${2.2 + (i % 5) * 0.3}s"></i>`).join("");
}

export function html(ctx) {
  window.__glcCampaign = { name: mem().name }; window.__glcCtx = ctx; globalThis.GLC_CAMPAIGN_LOGOS = ctx.CONFIG.CAMPAIGN_LOGOS || [];
  setTimeout(afterPaint, 0);
  return `<div class="cp" dir="rtl" lang="ar">
    ${stepHtml()}
    <footer class="cp-foot"><a href="#privacy">${esc(T("privacy"))}</a></footer>
  </div>`;
}

function dropSvg() {
  return `<svg viewBox="0 0 48 64" width="34" height="44"><path d="M24 2C24 2 4 26 4 41a20 20 0 0 0 40 0C44 26 24 2 24 2z" fill="${RED}"/><path d="M24 31v18M15 40h18" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>`;
}

// ---------- Zeichnen der Story ----------
const logoCache = {};
function loadImg(src) {
  return (logoCache[src] ||= new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }));
}
let fontsReady = null;
function fonts() {
  return (fontsReady ||= Promise.all(['700 96px "Readex Pro"', '400 56px "Readex Pro"', '600 40px "Readex Pro"'].map((f) => document.fonts?.load(f, "الخير abc").catch(() => {}))));
}

function drawDrop(g, cx, cy, s) {
  g.save(); g.translate(cx - s / 2, cy - s * 0.66); g.scale(s / 48, s / 48);
  g.fillStyle = RED; g.beginPath(); g.moveTo(24, 2); g.bezierCurveTo(24, 2, 4, 26, 4, 41); g.arc(24, 41, 20, Math.PI, 0, true); g.bezierCurveTo(44, 26, 24, 2, 24, 2); g.fill();
  g.strokeStyle = "#fff"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(24, 31); g.lineTo(24, 49); g.moveTo(15, 40); g.lineTo(33, 40); g.stroke();
  g.restore();
}

function cover(img, o = st) {
  const iw = img.naturalWidth || img.videoWidth || img.width, ih = img.naturalHeight || img.videoHeight || img.height;
  const sc = Math.max(W / iw, PHOTO_H / ih) * o.zoom; const w = iw * sc, h = ih * sc;
  // Ausschnitt so begrenzen, dass das Foto die Fläche immer füllt
  const mx = (w - W) / 2, my = (h - PHOTO_H) / 2;
  o.ox = Math.max(-mx, Math.min(mx, o.ox)); o.oy = Math.max(-my, Math.min(my, o.oy));
  return { x: (W - w) / 2 + o.ox, y: (PHOTO_H - h) / 2 + o.oy, w, h };
}

// opt: Beispielbild statt eigenem Foto (oben ausgerichtet), sonst das gewählte Foto mit Ausschnitt
export async function drawStory(cv, c, opt = null) {
  const img = opt ? opt.img : st.img; const o = opt ? { zoom: 1, ox: 0, oy: 1e5 } : st;
  await fonts();
  const logos = (await Promise.all([loadImg("assets/logo-wide.jpg"), ...(globalThis.GLC_CAMPAIGN_LOGOS || []).map(loadImg)]));
  const g = cv.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
  if (img) {
    const r = cover(img, o);
    g.save(); g.beginPath(); g.rect(0, 0, W, PHOTO_H); g.clip();
    // weiche, natürliche Farben
    if ("filter" in g) g.filter = "saturate(0.9) contrast(0.95) brightness(1.04)";
    g.drawImage(img, r.x, r.y, r.w, r.h); g.filter = "none";
    g.fillStyle = "rgba(255,248,240,0.07)"; g.fillRect(0, 0, W, PHOTO_H);
    g.restore();
  }
  // oben leicht dunkler für den Untertitel, unten Übergang in Weiß
  const top = g.createLinearGradient(0, 0, 0, 420); top.addColorStop(0, "rgba(0,0,0,0.28)"); top.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = top; g.fillRect(0, 0, W, 420);
  const fade = g.createLinearGradient(0, 760, 0, PHOTO_H); fade.addColorStop(0, "rgba(255,255,255,0)"); fade.addColorStop(0.55, "rgba(255,255,255,0.75)"); fade.addColorStop(1, "#fff"); g.fillStyle = fade; g.fillRect(0, 760, W, PHOTO_H - 760 + 2);

  g.direction = "rtl"; g.textAlign = "center"; g.textBaseline = "alphabetic";
  // Untertitel oben (unter der Instagram-Leiste)
  g.font = '500 44px "Readex Pro", "Tajawal", sans-serif'; g.fillStyle = "#fff"; g.shadowColor = "rgba(0,0,0,0.25)"; g.shadowBlur = 12;
  g.shadowBlur = 0; // kein Text über dem Gesicht

  drawDrop(g, W / 2, 1150, 70);
  g.fillStyle = NAVY; g.font = '700 96px "Readex Pro", "Tajawal", sans-serif'; g.fillText(T("cp_story_1"), W / 2, 1300);
  g.fillStyle = "#4a5568"; g.font = '400 56px "Readex Pro", "Tajawal", sans-serif'; g.fillText(c?.name ? T("cp_story_2n", { n: c.name }) : T("cp_story_2"), W / 2, 1385);
  g.direction = "ltr"; g.fillStyle = RED; g.font = '600 40px "Readex Pro", "Tajawal", sans-serif';
  if ("letterSpacing" in g) g.letterSpacing = "2px";
  g.fillText("Small act. Big impact.", W / 2, 1455); if ("letterSpacing" in g) g.letterSpacing = "0px";
  // Danke in vier Sprachen
  g.fillStyle = "#6b7280"; g.font = '500 34px "Readex Pro", "Tajawal", sans-serif';
  g.fillText("Danke · Thank you · Merci · Gracias", W / 2, 1515);

  // Logos: Graz zuerst und etwas größer, dann die Partner, getrennt durch feine Linien
  const ok = logos.filter(Boolean); const hs = ok.map((_, i) => (i === 0 ? 150 : 128));
  const ws = ok.map((im, i) => Math.min((im.naturalWidth / im.naturalHeight) * hs[i], i === 0 ? 220 : 190));
  const gap = 34; const total = ws.reduce((a, b) => a + b, 0) + gap * (ok.length - 1);
  let x = (W - total) / 2; const cy = 1625;
  ok.forEach((im, i) => {
    const w = ws[i], h = Math.min(hs[i], (im.naturalHeight / im.naturalWidth) * w);
    g.drawImage(im, x, cy - h / 2, w, h);
    if (i < ok.length - 1) { g.fillStyle = "#e2e8f0"; g.fillRect(x + w + gap / 2 - 1, cy - 45, 2, 90); }
    x += w + gap;
  });
}

function afterPaint() {
  if (st.step === "video") afterPaintVideo();
  const cv = document.getElementById("cp-canvas");
  if (cv && st.img) drawStory(cv, window.__glcCampaign);
  // Beispiele: so soll das Foto aussehen (mit dem eigenen Namen)
  ["cp-ex1", "cp-ex2"].forEach((id, i) => { const e = document.getElementById(id); if (e && !e.dataset.done) { e.dataset.done = "1"; loadImg(`assets/kampagne/blut-bsp-${i + 1}.jpg`).then((im) => im && drawStory(e, window.__glcCampaign, { img: im })); } });
  const v = document.getElementById("cp-video");
  if (v && st.stream && v.srcObject !== st.stream) { v.srcObject = st.stream; v.play?.().catch(() => {}); }
}

function stopCam() { st.stream?.getTracks().forEach((tr) => tr.stop()); st.stream = null; st.cam = false; }
function setImage(ctx, img) { st.saved = false; st.img = img; st.zoom = 1; st.ox = 0; st.oy = 1e5; /* oben ausrichten: das Gesicht ist meist oben */ ctx.render(); }

async function makeBlob() {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  await drawStory(cv, window.__glcCampaign);
  return new Promise((res) => cv.toBlob(res, "image/png"));
}

// Verschieben mit dem Finger / der Maus (ohne neu zu zeichnen der ganzen Seite)
let drag = null;
document.addEventListener("pointerdown", (e) => {
  const cv = e.target.closest?.("#cp-canvas"); if (!cv || !st.img) return;
  drag = { x: e.clientX, y: e.clientY, k: W / cv.clientWidth }; cv.setPointerCapture?.(e.pointerId); e.preventDefault();
});
document.addEventListener("pointermove", (e) => {
  if (!drag) return; const cv = document.getElementById("cp-canvas"); if (!cv) { drag = null; return; }
  st.ox += (e.clientX - drag.x) * drag.k; st.oy += (e.clientY - drag.y) * drag.k; drag.x = e.clientX; drag.y = e.clientY;
  drawStory(cv, window.__glcCampaign);
});
["pointerup", "pointercancel"].forEach((n) => document.addEventListener(n, () => { drag = null; }));

export const actions = {
  ...videoActions,
  cpvOpen(ctx) { st.prevStep = st.step; st.step = "video"; window.scrollTo(0, 0); ctx.render(); },
  cpvBack(ctx) { stopVideo(); st.step = st.prevStep || (mem().code ? "code" : mem().name ? "photo" : "name"); window.scrollTo(0, 0); ctx.render(); },
  cpName(ctx, f) { const n = f.querySelector("#cp-name").value.trim(); if (n.length < 2) return; remember({ name: n }); st.step = "photo"; window.scrollTo(0, 0); ctx.render(); },
  cpRestart(ctx) { if (!confirm(T("cp_restart_q"))) return; try { localStorage.removeItem(LS); } catch (e) { /* ohne Speicher */ } st.step = "name"; st.sp = null; st.noSeats = false; window.scrollTo(0, 0); ctx.render(); },
  spPick(ctx, el) { st.seatSel = Number(el.dataset.n); ctx.render(); },
  async spTake(ctx) {
    const m = mem(); const n = st.seatSel; if (!n) return;
    let r;
    try { r = await ctx.api.seatTake(m.name, n); }
    catch (e) { if (/seat_taken|seats_full/.test(e?.message || "")) { toast(T("sp_taken_err"), "bad"); st.seatSel = null; await loadSeats(ctx); return; } return ctx.act(() => Promise.reject(e)).catch(() => {}); }
    remember({ code: r.code, lang: r.lang, discount: r.discount, until: r.until || null, sent: false, seat: n });
    st.seatSel = null; st.step = "code"; st.confetti = true; window.scrollTo(0, 0); await loadSeats(ctx);
    setTimeout(() => { st.confetti = false; }, 4000);
  },
  spNormal(ctx) { st.noSeats = true; st.step = "lang"; window.scrollTo(0, 0); ctx.render(); },
  async spWait(ctx, f) {
    const phone = (f?.querySelector?.("#sp-phone")?.value || "").replace(/[^\d+]/g, "");
    await ctx.act(() => ctx.api.seatWait(mem().name, phone)); remember({ wait: true }); ctx.render();
  },
  spFriends() {
    const m = mem(); const u = location.origin + location.pathname.replace(/demo\.html$/, "") + "#blut";
    window.open("https://wa.me/?text=" + encodeURIComponent(T("sp_friends_msg", { s: seatLbl(m.seat || 1), u })), "_blank", "noopener");
  },
  cpToLang(ctx) { st.step = "lang"; window.scrollTo(0, 0); ctx.render(); },
  async cpLang(ctx, el) {
    const m = mem();
    // Französisch: zuerst die ISPITS-Gruppe mit Plätzen zeigen (wenn es eine offene Gruppe gibt)
    if (el.dataset.k === "fr" && !st.noSeats) { const sp = await loadSeats(ctx); if (sp) { st.seatSel = null; st.step = "seats"; window.scrollTo(0, 0); ctx.render(); return; } } const r = await ctx.act(() => ctx.api.promoClaim(m.name, el.dataset.k));
    remember({ code: r.code, lang: r.lang, discount: r.discount, until: r.until || null, sent: false }); st.step = "code"; st.confetti = true; window.scrollTo(0, 0); ctx.render();
    setTimeout(() => { st.confetti = false; }, 4000);
  },
  async cpSend(ctx, f) { const m = mem(); const phone = (f?.querySelector?.("#cp-phone")?.value || "").replace(/[^\d+]/g, "");
    await ctx.act(() => ctx.api.promoSend(m.code, phone || null)); remember({ sent: true }); window.scrollTo(0, 0); ctx.render(); },
  async cpCam(ctx) {
    try {
      st.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1920 }, height: { ideal: 1920 } }, audio: false });
      st.cam = true; st.camErr = false;
    } catch (e) { console.warn(e); st.camErr = true; st.cam = false; toast(T("cp_cam_err"), "bad"); }
    ctx.render();
  },
  cpCamStop(ctx) { stopCam(); ctx.render(); },
  cpSnap(ctx) {
    const v = document.getElementById("cp-video"); if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight;
    const g = c.getContext("2d"); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(v, 0, 0); // wie im Spiegel, so wie man sich sieht
    stopCam(); setImage(ctx, c);
  },
  cpFile(ctx, el) {
    const f = el.files?.[0]; if (!f || !/^image\//.test(f.type || "image/")) return;
    if (st.url) URL.revokeObjectURL(st.url);
    st.url = URL.createObjectURL(f); const i = new Image();
    i.onload = () => { el.value = ""; setImage(ctx, i); };
    i.onerror = () => toast(T("cp_bad_img"), "bad");
    i.src = st.url;
  },
  cpZoom(ctx, el) { st.zoom = Number(el.value) || 1; const cv = document.getElementById("cp-canvas"); if (cv) drawStory(cv, window.__glcCampaign); },
  async cpSave() {
    const b = await makeBlob(); if (!b) return;
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "graz-story.png"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(T("cp_saved"), "ok"); st.saved = true; window.__glcCtx?.render();
  },
  async cpShare() {
    const b = await makeBlob(); if (!b) return;
    const file = new File([b], "graz-story.png", { type: "image/png" });
    try { await navigator.share({ files: [file], title: "Small act. Big impact." }); st.saved = true; window.__glcCtx?.render(); }
    catch (e) { if (e?.name !== "AbortError") { console.warn(e); await actions.cpSave(); } }
  },
  // Code an jemanden aus der Familie schicken (WhatsApp), der Code bleibt derselbe
  cpFamily() {
    const m = mem(); if (!m.code) return;
    const msg = T("cp_family_msg", { a: m.discount, l: LNAME[m.lang] || "", c: m.code, d: dmyAr(m.until) });
    window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank", "noopener");
  },
  async cpCopy(ctx) {
    const code = mem().code; if (!code) return;
    try { await navigator.clipboard.writeText(code); }
    catch (e) { const r = document.createRange(); const n = document.getElementById("cp-codeval"); if (n) { r.selectNodeContents(n); const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand?.("copy"); } }
    toast(T("cp_copied"), "ok");
  },
};
