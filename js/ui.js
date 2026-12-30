// Kleine UI-Helfer: Escaping, Icons, Avatare, Datum, Toast, Konfetti
import { lang, t } from "./i18n.js";
import { isAv, avSvg, parseAv } from "./avatar-art.js";

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const P = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  learn: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/><path d="M22 9v6"/>',
  school: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  chat: '<path d="M21 3 10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  heart: '<path d="M12 20.5s-8-4.8-8-10.7A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.8c0 5.9-8 10.7-8 10.7z"/>',
  comment: '<path d="M20 12a8 8 0 0 1-11.8 7L4 20l1.1-4A8 8 0 1 1 20 12z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  clip: '<path d="M20.5 11.5 12 20a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L9.7 17.7a1.7 1.7 0 0 1-2.4-2.4L15 7.6"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
  flame: '<path d="M12 2.5c.8 3.6 5.5 5.6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.8 1.6-4.6 2.6-5.6.1 1.8.9 3 2 3.1-.4-3 .1-5.6.9-8.5z"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9.5 17h5"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>',
  book: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
  letter: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  thermo: '<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M12 9v6"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17" cy="9" r="2.8"/><path d="M16.5 14.6c2.7.2 4.4 2 5 4.9"/>',
  chart: '<path d="M4 20V4M4 20h16"/><rect x="7" y="11" width="3" height="6" rx="1"/><rect x="12" y="7" width="3" height="10" rx="1"/><rect x="17" y="13" width="3" height="4" rx="1"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M14.5 8.5l2 2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  send: '<path d="M4 12 20 4l-4 16-4-7z"/><path d="M12 13 20 4"/>',
  wallet: '<path d="M4 7a2 2 0 0 1 2-2h11v4"/><path d="M4 7v11a2 2 0 0 0 2 2h14V9H6a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1.3"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  gift: '<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0"/>',
  qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>',

};
export function icon(name, size = 22, extra = "") {
  return `<svg class="ic ${extra}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ""}</svg>`;
}

const ROLE_COLOR = { admin: "var(--red)", teacher: "var(--navy)", parent: "var(--gold-deep)", student: "var(--green)", reception: "var(--ink-2)" };
export function avatar(name, role, size = 40, url = null) {
  if (isAv(url)) return `<span class="avatar av" style="--s:${size}px">${avSvg(parseAv(url))}</span>`;
  if (url) return `<span class="avatar img" style="--s:${size}px;--c:${ROLE_COLOR[role] || "var(--muted)"}"><img src="${esc(url)}" alt="" loading="lazy"></span>`;
  const ini = String(name || "?").replace(/\(.*?\)/g, "").trim().split(/\s+/).filter((w) => /\p{L}/u.test(w[0] || "")).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";
  return `<span class="avatar" style="--s:${size}px;--c:${ROLE_COLOR[role] || "var(--muted)"}">${esc(ini)}</span>`;
}
export function rolePill(role) {
  if (!role) return "";
  const cls = { admin: "red", teacher: "navy", parent: "gold", student: "green", reception: "outline" }[role];
  return `<span class="pill ${cls}">${esc(t("role_" + role))}</span>`;
}

const LOC = { de: "de-AT", en: "en-GB", fr: "fr-FR", ar: "ar-MA" };
export const loc = () => LOC[lang()] || "de-AT";
// Doppeltes Tippen darf nie doppelt buchen: eine Aktion läuft immer nur einmal gleichzeitig
const busy = new WeakSet();
// Namenssuche: egal ob Groß/klein, Akzente, doppelte Leerzeichen oder Reihenfolge; Mohamed findet auch Mohammed.
const foldName = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").replace(/(.)\1+/gu, "$1").replace(/ou/g, "u").replace(/o/g, "u").trim();
export const nameHit = (name, q) => { const hay = foldName(name); const words = foldName(q).split(" ").filter(Boolean); return !!words.length && words.every((w) => hay.includes(w)); };
export const once = (fn) => async (ctx, ...args) => {
  if (busy.has(ctx)) return; busy.add(ctx);
  try { return await fn(ctx, ...args); } finally { busy.delete(ctx); }
};
export function todayISO(d = new Date()) {
  const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10);
}
export function fmtDate(iso, opts = { weekday: "short", day: "numeric", month: "short" }) {
  if (!iso) return ""; return new Date(String(iso).slice(0, 10) + "T12:00:00").toLocaleDateString(loc(), opts);
}
export function fmtDateTime(ts) {
  return new Date(ts).toLocaleString(loc(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
export function relTime(ts) {
  const s = (Date.now() - new Date(ts).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(loc(), { numeric: "auto" });
  if (s < 60) return rtf.format(0, "minute");
  if (s < 3600) return rtf.format(-Math.floor(s / 60), "minute");
  if (s < 86400) return rtf.format(-Math.floor(s / 3600), "hour");
  if (s < 604800) return rtf.format(-Math.floor(s / 86400), "day");
  return fmtDate(ts);
}
export function dayNames() { return [1, 2, 3, 4, 5, 6, 7].map((i) => new Date(2024, 0, i).toLocaleDateString(loc(), { weekday: "short" })); }

let toastT;
export function toast(msg, kind = "") {
  let el = $("#toast"); if (!el) { el = document.createElement("div"); el.id = "toast"; el.setAttribute("aria-live", "polite"); document.body.appendChild(el); }
  el.innerHTML = `<span class="${kind}"></span>`; el.firstChild.textContent = msg;
  clearTimeout(toastT); toastT = setTimeout(() => (el.innerHTML = ""), 2800);
}

export function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = document.createElement("canvas"); c.className = "confetti"; document.body.appendChild(c);
  const ctx = c.getContext("2d"); const W = (c.width = innerWidth), H = (c.height = innerHeight);
  const cols = ["#13305e", "#e8141b", "#f4c20d", "#2ba84a", "#4a8cff"];
  const ps = Array.from({ length: 140 }, () => ({ x: W / 2 + (Math.random() - 0.5) * 120, y: H * 0.35, vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 13 - 4, r: Math.random() * 6 + 4, c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3 }));
  let f = 0;
  (function tick() {
    ctx.clearRect(0, 0, W, H);
    ps.forEach((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.vx *= 0.99; p.a += p.va; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); });
    if (++f < 150) requestAnimationFrame(tick); else c.remove();
  })();
}

export function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

export function speak(text, l) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = { de: "de-DE", en: "en-GB", fr: "fr-FR", ar: "ar-SA" }[l] || "de-DE"; u.rate = 0.9;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) { /* Sprachausgabe nicht verfügbar */ }
}

export function errMsg(e) {
  const m = (e && (e.message || e.error || e.code)) || "";
  if (/invalid login|invalid_credentials|Invalid login/i.test(m)) return t("err_login");
  if (/username_taken/.test(m)) return t("err_username_taken");
  if (/bad_username/.test(m)) return t("err_bad_username");
  if (/weak_password/.test(m)) return t("err_weak_password");
  if (/day locked/i.test(m)) return t("blk_err");
  if (/level_required|level required/i.test(m)) return t("lvl_missing");
  if (/stop_reason_required/i.test(m)) return t("stop_reason");
  { const pm = /promo_(unknown|used|disabled|ended|expired|story_needed|course|not_first|no_price|kids)/.exec(m); if (pm) return t("pr_why_" + pm[1]); }
  if (/not allowed|row-level|permission|admins_only/i.test(m)) return t("err_denied");
  if (/fetch|network/i.test(m)) return t("err_network");
  if (/not_signed_in|JWT|401/i.test(m)) return t("err_session");
  return t("err_generic") + (m ? ` (${String(m).slice(0, 90)})` : "");
}

// Fotos vor dem Hochladen verkleinern (max. 1600 px, JPEG ~80 %) – spart Speicher in der Gratis-Version
export async function compressImage(file, max = 1600, quality = 0.8) {
  if (!file || !/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) || file.size < 250 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", quality));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch (e) { return file; }
}

// Datei im Browser herunterladen (Backup, CSV)
export function downloadFile(name, text, type = "application/json") {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// Profilbild: quadratisch zuschneiden (Mitte) und verkleinern
export async function cropSquare(file, size = 480) {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const c = document.createElement("canvas"); c.width = c.height = size;
  c.getContext("2d").drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, size, size);
  const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
  return new File([blob], "profil.jpg", { type: "image/jpeg" });
}
