// Video-Story im Rahmen der Blutspende-Aktion (Teil von #blut). Ohne Ton, Full-HD.
// Eigenes Video (bis 30 s) oder Foto → Rahmen mit den 4 Logos (ohne weißen Hintergrund) → neues Video zum Teilen.
// Alles passiert NUR auf dem Handy: nichts wird hochgeladen oder gespeichert.
// Rahmen: „lines" (feine Striche), „pulse" (Herzschlag-Linie, bewegt sich), „drop" (feiner Rahmen + pochender Tropfen).
import { esc, icon, toast } from "../ui.js";
import { tIn } from "../i18n.js";

const T = (k, v) => tIn("ar", k, v);
// Gezeichnet wird in 720×1280-Einheiten, ausgegeben in Full-HD 1080×1920 (schärfer)
const VW = 720, VH = 1280, SC = 1.5, MAX_S = 30, PHOTO_S = 6;
const RED = "#e30613";
const LOGOS = ["assets/kampagne/v-p3.png", "assets/kampagne/v-p2.png", "assets/kampagne/v-p1.png", "assets/kampagne/v-graz.png"];
const TEXT = { en: ["Small act.", " Big impact."], fr: ["Petit geste.", " Grand impact."] };
const vs = { frame: "pulse", text: "en", kind: null, url: null, el: null, busy: false, out: null, outUrl: null, outExt: "mp4" };

let logoImgs = null;
function loadLogos() {
  if (logoImgs) return logoImgs;
  logoImgs = LOGOS.map((src) => { const i = new Image(); i.src = src; return i; });
  return logoImgs;
}

// ---------- Zeichnen ----------
function cover(g, m, w, h) {
  const mw = m.videoWidth || m.naturalWidth || m.width, mh = m.videoHeight || m.naturalHeight || m.height; if (!mw || !mh) return;
  const s = Math.max(w / mw, h / mh); const dw = mw * s, dh = mh * s;
  g.drawImage(m, (w - dw) / 2, (h - dh) / 2, dw, dh);
}
function logosRow(g, lines) {
  const imgs = loadLogos().filter((i) => i.complete && i.naturalWidth); if (imgs.length < LOGOS.length) return;
  const hs = [70, 70, 76, 88]; const gap = lines ? 40 : 30;
  const ws = imgs.map((im, k) => im.naturalWidth * hs[k] / im.naturalHeight);
  const total = ws.reduce((a, b) => a + b, 0) + gap * (imgs.length - 1); let x = (VW - total) / 2; const base = VH - 42;
  g.save(); g.shadowColor = "rgba(0,0,0,.25)"; g.shadowBlur = 4; g.shadowOffsetY = 1;
  imgs.forEach((im, k) => {
    g.drawImage(im, x, base - hs[k], ws[k], hs[k]); x += ws[k];
    if (lines && k < imgs.length - 1) { g.shadowBlur = 0; g.fillStyle = "rgba(20,33,61,.35)"; g.fillRect(x + gap / 2 - 1, base - 46, 2, 40); g.shadowBlur = 4; }
    x += gap;
  });
  g.restore();
}
function caption(g, y) {
  const tx = TEXT[vs.text]; if (!tx) return;
  g.save(); g.direction = "ltr"; g.textAlign = "left"; g.fillStyle = "#fff"; g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 12;
  const f1 = '700 30px "Readex Pro", sans-serif', f2 = '500 30px "Readex Pro", sans-serif';
  if ("letterSpacing" in g) g.letterSpacing = "3px";
  g.font = f1; const w1 = g.measureText(tx[0]).width; g.font = f2; const w2 = g.measureText(tx[1]).width;
  let x = (VW - w1 - w2) / 2; g.font = f1; g.fillText(tx[0], x, y); x += w1; g.font = f2; g.fillText(tx[1], x, y);
  g.restore();
}
// Herzschlag: Grundlinie mit einem Ausschlag alle 360 px, läuft nach links wie am Monitor
function ecgY(x) {
  const p = ((x % 360) + 360) % 360;
  if (p < 150 || p > 260) return 0;
  const k = [[150, 0], [165, -6], [175, 0], [185, -46], [197, 40], [210, -64], [222, 22], [232, 0], [244, -14], [256, 0], [260, 0]];
  for (let i = 1; i < k.length; i++) if (p <= k[i][0]) { const [x0, y0] = k[i - 1], [x1, y1] = k[i]; return y0 + (y1 - y0) * (p - x0) / (x1 - x0); }
  return 0;
}
// Feste Teile (Logos, Text, weißer Rahmen) werden nur EINMAL gezeichnet und dann aufgelegt.
// Vorher wurde alles mit Schatten in jedem Bild neu gezeichnet → auf dem iPhone zu langsam (Video sah aus wie Fotos).
let over = null, overKey = "";
function overlay() {
  const ready = loadLogos().every((i) => i.complete && i.naturalWidth);
  const key = vs.frame + "|" + vs.text + "|" + ready;
  if (over && overKey === key) return over;
  over = over || document.createElement("canvas"); over.width = VW * SC; over.height = VH * SC; overKey = key;
  const g = over.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, over.width, over.height); g.setTransform(SC, 0, 0, SC, 0, 0);
  if (vs.frame === "pulse") caption(g, VH - 280);
  else if (vs.frame === "drop") {
    g.save(); g.strokeStyle = "rgba(255,255,255,.92)"; g.lineWidth = 3; const m = 26, r = 34;
    g.beginPath(); g.roundRect ? g.roundRect(m, m, VW - 2 * m, VH - 2 * m, r) : g.rect(m, m, VW - 2 * m, VH - 2 * m); g.stroke(); g.restore();
    caption(g, VH - 150);
  } else caption(g, VH - 150);
  logosRow(g, vs.frame === "lines");
  return over;
}
export function drawFrame(g, media, t) {
  g.setTransform(SC, 0, 0, SC, 0, 0);
  g.fillStyle = "#111"; g.fillRect(0, 0, VW, VH);
  if (media) cover(g, media, VW, VH);
  if (vs.frame === "pulse") {
    const y0 = VH - 190; const off = t * 180;
    g.save(); g.strokeStyle = RED; g.lineWidth = 5; g.lineJoin = "round"; g.lineCap = "round";
    g.beginPath(); for (let x = 0; x <= VW; x += 6) { const y = y0 + ecgY(x + off); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore();
  } else if (vs.frame === "drop") {
    const m = 26; const s = 1 + 0.08 * Math.sin(t * 4.5);
    g.save(); g.translate(VW / 2, m + 6); g.scale(s, s);
    g.beginPath(); g.moveTo(0, -24); g.bezierCurveTo(0, -24, -22, 4, -22, 16); g.arc(0, 16, 22, Math.PI, 0, true); g.bezierCurveTo(22, 4, 0, -24, 0, -24); g.closePath();
    g.fillStyle = RED; g.fill(); g.lineWidth = 4; g.strokeStyle = "#fff"; g.stroke(); g.restore();
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(overlay(), 0, 0);
}

// ---------- Vorschau-Schleife ----------
let raf = 0, t0 = 0;
function loop(now) {
  const cv = document.getElementById("cpv-canvas"); if (!cv) { raf = 0; return; }
  if (!t0) t0 = now; drawFrame(cv.getContext("2d"), vs.el, (now - t0) / 1000);
  raf = requestAnimationFrame(loop);
}
export function afterPaintVideo() { loadLogos(); if (!raf) raf = requestAnimationFrame(loop); }

// ---------- Seite ----------
const canShareFile = (f) => { try { return !!navigator.canShare && navigator.canShare({ files: [f] }); } catch (e) { return false; } };
const canRecord = () => typeof MediaRecorder !== "undefined" && !!HTMLCanvasElement.prototype.captureStream;
export function videoHtml() {
  const chip = (g, k, label, on) => `<button class="cpv-chip ${on ? "on" : ""}" data-act="cpvSet" data-g="${g}" data-k="${k}" ${vs.busy ? "disabled" : ""}>${label}</button>`;
  return `<div class="cp-body cp-pad cpv">
    <button class="link-btn" data-act="cpvBack" ${vs.busy ? "disabled" : ""}>→ ${esc(T("cpv_back"))}</button>
    <h2 class="cp-h2">🎬 ${esc(T("cpv_title"))}</h2>
    <p class="cp-lead">${esc(T("cpv_lead"))}</p>
    <canvas id="cpv-canvas" width="${VW * SC}" height="${VH * SC}" aria-label="${esc(T("cp_preview"))}"></canvas>
    <div class="cpv-row"><span>${esc(T("cpv_frame"))}</span>${chip("frame", "lines", "∣∣ " + esc(T("cpv_f_lines")), vs.frame === "lines")}${chip("frame", "pulse", "〰 " + esc(T("cpv_f_pulse")), vs.frame === "pulse")}${chip("frame", "drop", "🩸 " + esc(T("cpv_f_drop")), vs.frame === "drop")}</div>
    <div class="cpv-row"><span>${esc(T("cpv_text"))}</span>${chip("text", "en", "English", vs.text === "en")}${chip("text", "fr", "Français", vs.text === "fr")}${chip("text", "none", esc(T("cpv_none")), vs.text === "none")}</div>
    ${vs.out ? `<div class="cp-out">
        <button class="btn big" data-act="cpvShare">${icon("download", 20)} ${esc(T("cpv_save"))}</button>
      </div>
      <p class="cp-wait">✅ ${esc(T("cpv_done"))}</p>
      <p class="muted small">${esc(T("cpv_save_hint"))}</p>`
    : vs.busy ? `<div class="cpv-prog"><i id="cpv-bar"></i></div><p class="muted small" id="cpv-msg">${esc(T("cpv_making"))}</p>`
    : vs.el ? `<button class="cp-btn green" data-act="cpvMake">✨ ${esc(T("cpv_make"))}</button>` : ""}
    ${vs.el && !vs.busy ? `<button class="link-btn" data-act="cpvPhoto">🖼️ ${esc(T("cpv_as_photo"))}</button>` : ""}
    ${vs.busy ? "" : `<div class="cp-pick">
      <label class="btn big" for="cpv-rec">${icon("camera", 20)} ${esc(T(vs.el ? "cpv_other" : "cpv_rec"))}</label>
      <label class="btn big ghost" for="cpv-file">${icon("image", 20)} ${esc(T("cpv_pick"))}</label>
      <input id="cpv-rec" class="sr-only" type="file" accept="video/*" capture="user" data-change="cpvFile">
      <input id="cpv-file" class="sr-only" type="file" accept="video/*,image/*" data-change="cpvFile">
    </div>`}
    <p class="muted small">${esc(T("cpv_max", { n: MAX_S }))}</p>
    ${canRecord() ? "" : `<p class="cp-need">${esc(T("cpv_unsupported"))}</p>`}
    <p class="cp-privacy">${icon("lock", 14)} ${esc(T("cpv_privacy"))}</p>
  </div>`;
}

function setMedia(ctx, file) {
  if (vs.url) URL.revokeObjectURL(vs.url);
  if (vs.el?.pause) vs.el.pause(); vs.el?.remove?.();
  vs.url = URL.createObjectURL(file); vs.out = null;
  if (/^video\//.test(file.type) || /\.(mov|mp4|webm|m4v)$/i.test(file.name)) {
    const v = document.createElement("video"); v.src = vs.url; v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute("playsinline", "");
    v.style.cssText = "position:fixed;right:0;bottom:0;width:4px;height:4px;opacity:.01;pointer-events:none;z-index:-1"; document.body.appendChild(v);
    v.onloadeddata = () => { vs.kind = "video"; vs.el = v; v.play().catch(() => {}); ctx.render(); };
    v.onerror = () => toast(T("cp_bad_img"), "bad");
  } else {
    const i = new Image(); i.onload = () => { vs.kind = "image"; vs.el = i; ctx.render(); }; i.onerror = () => toast(T("cp_bad_img"), "bad"); i.src = vs.url;
  }
}

async function record(ctx) {
  if (!vs.el || !canRecord()) { toast(T("cpv_unsupported"), "bad"); return; }
  // erst die Seite auf „wird erstellt" stellen, DANN die (neue) Leinwand aufnehmen
  vs.busy = true; ctx.render(); await new Promise((ok) => requestAnimationFrame(() => ok()));
  const cv = document.getElementById("cpv-canvas"); if (!cv) { vs.busy = false; ctx.render(); return; }
  const stream = cv.captureStream(30);
  const v = vs.kind === "video" ? vs.el : null;
  // ohne Ton (Wunsch Abdou): nur das Bild wird aufgenommen
  const mime = ["video/mp4;codecs=avc1.640028", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((m) => MediaRecorder.isTypeSupported?.(m)) || "";
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 12000000 } : undefined);
  const parts = []; rec.ondataavailable = (e) => { if (e.data?.size) parts.push(e.data); };
  const len = v ? Math.min(v.duration || MAX_S, MAX_S) : PHOTO_S;
  const done = new Promise((ok) => { rec.onstop = ok; });
  if (v) { v.pause(); v.loop = false; v.currentTime = 0; await new Promise((ok) => { v.onseeked = ok; setTimeout(ok, 400); }); }
  rec.start(); if (v) await v.play().catch(() => {});
  const start = performance.now();
  const tick = setInterval(() => {
    const s = (performance.now() - start) / 1000; const bar = document.getElementById("cpv-bar"); if (bar) bar.style.width = Math.min(100, s / len * 100) + "%";
    if (s >= len || (v && v.ended)) { clearInterval(tick); rec.stop(); }
  }, 100);
  await done;
  if (v) { v.loop = true; v.play().catch(() => {}); }
  stream.getTracks().forEach((tr) => { if (tr.kind === "video") tr.stop(); });
  const type = (rec.mimeType || mime || "video/webm").split(";")[0];
  const out = new Blob(parts, { type }); vs.busy = false;
  if (out.size < 20000) { vs.out = null; ctx.render(); toast(T("cpv_failed"), "bad"); return; }
  vs.out = out; vs.outExt = type.includes("mp4") ? "mp4" : "webm"; ctx.render();
}

export const videoActions = {
  cpvSet(ctx, el) { vs[el.dataset.g] = el.dataset.k; vs.out = null; ctx.render(); },
  cpvFile(ctx, el) { const f = el.files?.[0]; el.value = ""; if (f) setMedia(ctx, f); },
  async cpvMake(ctx) { try { await record(ctx); } catch (e) { console.warn(e); vs.busy = false; toast(T("cpv_unsupported"), "bad"); ctx.render(); } },
  cpvSave() {
    if (!vs.out) return; const a = document.createElement("a"); a.href = URL.createObjectURL(vs.out); a.download = "graz-blut-story." + vs.outExt;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6000); toast(T("cp_saved"), "ok");
  },
  async cpvShare() {
    if (!vs.out) return; const file = new File([vs.out], "graz-blut-story." + vs.outExt, { type: vs.out.type });
    if (!canShareFile(file)) return videoActions.cpvSave();
    try { await navigator.share({ files: [file] }); } catch (e) { if (e?.name !== "AbortError") videoActions.cpvSave(); }
  },
  // Notlösung: dasselbe Bild mit Rahmen als Foto (geht auf jedem Handy)
  async cpvPhoto() {
    const c = document.createElement("canvas"); c.width = VW * SC; c.height = VH * SC; drawFrame(c.getContext("2d"), vs.el, 0.6);
    const b = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.92)); if (!b) return;
    const file = new File([b], "graz-blut-story.jpg", { type: "image/jpeg" });
    if (canShareFile(file)) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e?.name === "AbortError") return; } }
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 6000); toast(T("cp_saved"), "ok");
  },
};
export function stopVideo() { if (vs.el?.pause) vs.el.pause(); }
