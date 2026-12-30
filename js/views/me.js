// Startseite für Schüler:innen und Eltern ("ديالي"): Mitgliedskarte, nächste Stunde, Buch, Lehrer-Notiz, Niveau, Neuigkeiten.
// Eltern sehen eine Karte pro Kind (zum Wischen) und darunter alles zum gewählten Kind.
// Kinder bekommen ein Tier-Symbol statt Foto (Regel: keine Fotos von Kindern in der App).
import { esc, icon, avatar, fmtDate, todayISO, dayNames, loc } from "../ui.js";
import { parseDays, startOf } from "./school.js";
import { bookForCourse } from "../wb/books.js";
import { summary as bookSummary, bookStats, loadAll, myBooks, ensureLoaded } from "./workbook.js";
import { banner as placementBanner, loadMine as loadPlacement } from "./placement.js";
import { banner as dtBanner, loadMine as loadDt } from "./dtest.js";

const ANIMALS = ["🐪", "🦁", "🐬", "🦊", "🐢", "🦉", "🐼", "🚀"];
const animal = (id) => ANIMALS[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % ANIMALS.length];
const FLAGS = {
  de: '<svg viewBox="0 0 5 3"><rect width="5" height="1" fill="#000"/><rect y="1" width="5" height="1" fill="#DD0000"/><rect y="2" width="5" height="1" fill="#FFCE00"/></svg>',
  fr: '<svg viewBox="0 0 3 2"><rect width="1" height="2" fill="#002654"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#CE1126"/></svg>',
  en: '<svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice"><clipPath id="me-us"><path d="M0,0v30h60V0z"/></clipPath><clipPath id="me-ut"><path d="M30,15h30v15zv15H0zH0V0zV0h30z"/></clipPath><g clip-path="url(#me-us)"><path d="M0,0v30h60V0z" fill="#012169"/><path d="M0,0 60,30M60,0 0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 60,30M60,0 0,30" clip-path="url(#me-ut)" stroke="#C8102E" stroke-width="4"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></g></svg>',
};
const langOf = (c) => { const l = `${c.language || ""} ${c.course || ""}`.toLowerCase(); return /deut|germ|allem/.test(l) ? "de" : /fran|fren/.test(l) ? "fr" : /engl|angl/.test(l) ? "en" : null; };
const LANG_NAME = { de: "Deutsch", en: "English", fr: "Français" };

export function enter(ctx) {
  const { api, S } = ctx;
  ctx.load("myCards", () => (api.myCards ? api.myCards() : Promise.resolve([])).catch(() => [])).then((cards) => {
    // Bücher der Kinder laden (für den Fortschritt auf der Eltern-Seite)
    const bs = [...new Set((cards || []).map((c) => bookForCourse({ name: c.course, level: c.course_level, language: c.language })).filter(Boolean))];
    if (bs.length) loadAll(ctx, bs);
  });
  ctx.load("myGifts", () => (api.myGifts ? api.myGifts() : Promise.resolve([])).catch(() => []));
  ctx.load("myNotes", () => (api.myProgressNotes ? api.myProgressNotes() : Promise.resolve([])).catch(() => []));
  if (!S.data.posts) ctx.load("posts", () => api.posts());
  if (S.me.role === "student") { ensureLoaded(ctx); loadAll(ctx); }
  loadPlacement(ctx); loadDt(ctx);
}

// Nächste Unterrichtsstunde aus Tagen + Uhrzeit der Gruppe
function nextClass(c) {
  const days = parseDays(c.days); if (!days.length) return null;
  const st = startOf(c.time_range); const now = new Date();
  for (let k = 0; k < 8; k++) {
    const d = new Date(now); d.setDate(now.getDate() + k); const idx = (d.getDay() + 6) % 7;
    if (!days.includes(idx)) continue;
    if (k === 0 && st !== "99:99" && st <= `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`) continue;
    return { k, idx };
  }
  return null;
}
function whenTxt(ctx, n) { const { t } = ctx; if (!n) return ""; return n.k === 0 ? t("me_today_word") : n.k === 1 ? t("me_tomorrow_word") : dayNames()[n.idx]; }

function card(ctx, c, flipped, own) {
  const { t, S } = ctx; const today = todayISO(); const paid = c.next_payday && c.next_payday > today;
  const kid = c.is_kid; const pic = own && !kid ? S.me.avatar_url : null; const no = "GLC " + String(c.no || "").padStart(4, "0");
  const lv = bookForCourse({ name: c.course, level: c.course_level, language: c.language })?.level || c.level || "";
  return `<button class="me-pass ${kid ? "kid" : ""} ${flipped ? "turned" : ""}" data-act="meFlip" data-id="${esc(c.id)}" aria-label="${esc(t("me_tap_flip"))}">
    <span class="me-face front">
      <span class="me-r"><img class="me-lg" src="assets/logo-wide.jpg" alt="Graz Language Center">${lv ? `<span class="me-lvl" dir="ltr">${esc(lv)}</span>` : ""}</span>
      <span class="me-paid ${paid ? "" : "due"}"><i></i>${esc(paid ? t("me_paid_until", { d: fmtDate(c.next_payday) }) : c.next_payday ? t("me_pay_due", { d: fmtDate(c.next_payday) }) : "")}</span>
      <span class="me-who"><span><b class="me-nm" dir="ltr">${esc(c.name)}</b><small class="me-gp" dir="ltr">${esc(c.course || "")} · ${esc(no)}</small></span>
        <span class="me-ph">${pic ? `<img src="${esc(pic)}" alt="">` : kid ? animal(c.id) : esc(String(c.name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase())}</span></span>
    </span>
    <span class="me-face back">
      <span class="me-r"><b>🎁 ${esc(t("me_offers"))}</b><span class="me-no" dir="ltr">${esc(no)}</span></span>
      <span class="me-offer"><span>🤝</span><span><b>${esc(t("me_offer_friend"))}</b><small>${esc(t("me_offer_friend_txt"))}</small></span><span class="me-soon">${esc(t("me_soon"))}</span></span>
      ${c.since || c.last_payment ? `<span class="me-offer"><span>⭐</span><span>${c.since ? `<b>${esc(t("me_member_since", { d: fmtDate(c.since) }))}</b>` : ""}${c.last_payment ? `<small>${esc(t("me_last_pay", { d: fmtDate(c.last_payment) }))}</small>` : ""}</span></span>` : ""}
    </span>
  </button>`;
}

const row = (ic, color, title, sub, extra = "", act = "") => `<div class="me-row" ${act}><span class="me-ico" style="background:${color}">${icon(ic, 17)}</span><span class="grow"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}${extra}</span></div>`;

function classRow(ctx, c) {
  const { t } = ctx; const n = nextClass(c);
  if (!n) return "";
  return row("calendar", "#ff3b30", esc(t("me_next_class", { d: whenTxt(ctx, n) })), `<span dir="ltr">${esc([c.time_range, c.room, c.teacher].filter(Boolean).join(" · "))}</span>`);
}
function levelRow(ctx, c) {
  const { t } = ctx; if (!c.level) return ""; const lg = langOf(c); const base = c.last_exam || c.level_at; let nx = null;
  if (base) { const d = new Date(base); d.setMonth(d.getMonth() + 3); nx = d.toISOString().slice(0, 10); }
  return `<div class="me-row"><span class="me-flag">${FLAGS[lg] || ""}</span><span class="grow"><b><span class="me-lvbig" dir="ltr">${esc(c.level)}</span> <small style="display:inline">· ${esc(LANG_NAME[lg] || c.language || "")}</small></b>${nx ? `<small>${esc(t("me_next_exam", { d: fmtDate(nx) }))}</small>` : ""}</span></div>`;
}
function noteRow(ctx, notes) {
  const { t } = ctx; const n = notes?.[0]; if (!n) return "";
  const txt = n.text || n.note || n.comment || [n.strengths, n.work_on].filter(Boolean).join(" · ") || "";
  return row("chat", "#34c759", esc(n.teacher_name || t("me_teacher")), esc(fmtDate(n.day)), txt ? `<span class="me-quote" dir="auto">${esc(txt)}</span>` : "", `data-act="meNotes" role="button"`);
}
function newsGroup(ctx) {
  return "";   // Neuigkeiten entfernt (Abdou, 23.12.)
  const { t, S } = ctx; const posts = (S.data.posts || []).slice(0, 2); if (!posts.length) return "";
  return `<div class="me-hd">${esc(t("me_news"))}</div><div class="me-group">${posts.map((p) => `<a class="me-row" href="#feed"><span class="me-ico" style="background:#8e8e93">${icon("bell", 17)}</span><span class="grow"><b dir="auto">${esc(p.title || String(p.body || "").slice(0, 60))}</b><small>${esc(ctx.name(p.author_id))}</small></span>${icon("back", 14, "fwd")}</a>`).join("")}</div>`;
}

export function html(ctx) {
  const { t, S } = ctx; const cards = S.data.myCards; const parent = S.me.role === "parent";
  const date = new Date().toLocaleDateString(loc(), { weekday: "long", day: "numeric", month: "long" });
  const head = `<div class="me-date">${esc(date)}</div><h1 class="me-h1">${esc(t(parent ? "me_title_parent" : "me"))} ${avatar(S.me.display_name, S.me.role, 36, S.me.avatar_url)}</h1>`;
  if (!cards) return `<div class="page me-page">${head}<div class="skeleton row-sk"></div><div class="skeleton row-sk"></div></div>`;
  const flips = S.ui.meFlip || {};
  if (parent) return parentHtml(ctx, head, cards, flips);
  const mine = cards.filter((c) => c.profile_id === S.me.id);
  const c = mine[0];
  const sum = bookSummary(ctx); const notes = (S.data.myNotes || []);
  return `<div class="page me-page">${head}
    ${c ? card(ctx, c, flips[c.id], true) : `<div class="me-group"><div class="me-row"><span class="grow"><b>${esc(S.me.display_name)}</b><small>${esc(t("me_no_card"))}</small></span></div></div>`}
    ${placementBanner(ctx)}
    ${dtBanner(ctx)}
    <div class="me-hd">${esc(t("me_today"))}</div>
    <div class="me-group">
      ${c ? classRow(ctx, c) : ""}
      ${sum ? row("book", "#007aff", esc(t("me_book")), `<span dir="ltr">Lektion ${sum.lesson}${sum.next ? " · Übung " + esc(sum.next) : ""}</span>`, sum.total ? `<span class="me-prog"><i style="width:${Math.round(sum.done / sum.total * 100)}%"></i></span>` : "", `data-act="meBook" role="button"`) : ""}
      ${sum?.due ? row("bolt", "#ff9500", esc(t("me_review", { n: sum.due })), esc(t("wb_due_hint")), "", `data-act="meBook" role="button"`) : ""}
      ${!c && !sum ? `<div class="me-row"><span class="grow"><small>${esc(t("me_nothing"))}</small></span></div>` : ""}
    </div>
    ${notes.length ? `<div class="me-hd">${esc(t("me_from_teacher"))}</div><div class="me-group">${noteRow(ctx, notes)}</div>` : ""}
    ${giftsGroup(ctx, S.data.myGifts)}
    ${mine.some((x) => x.level) ? `<div class="me-hd">${esc(t("me_level"))}</div><div class="me-group">${mine.map((x) => levelRow(ctx, x)).join("")}</div>` : ""}
    ${newsGroup(ctx)}
  </div>`;
}

// «الهدايا ديالي»: dieselbe Einlösung (Code, Rechnung) für Schüler:in und verknüpfte Eltern
function giftsGroup(ctx, gifts) {
  const { t, S } = ctx; if (!gifts?.length) return "";
  const parent = S.me.role === "parent";
  return `<div class="me-hd">${esc(t("me_gifts"))}</div><div class="me-group">${gifts.map((g) => row("gift", "#e30613",
    `${parent ? esc(g.student.split(" ")[0]) + " · " : ""}${esc(t("me_gift_line", { d: String(Math.round(g.discount)) }))}`,
    `<span dir="ltr">${esc(g.code)}</span> · ${esc(g.campaign)} · ${esc(t("me_gift_paid", { a: String(Math.round(g.final)), o: String(Math.round(g.original)), d: fmtDate(g.paid_on || String(g.at).slice(0, 10)) }))}`)).join("")}</div>`;
}

function parentHtml(ctx, head, cards, flips) {
  const { t, S } = ctx; const i = Math.min(S.ui.meKid || 0, Math.max(0, cards.length - 1)); const c = cards[i];
  if (!c) return `<div class="page me-page">${head}<div class="me-group"><div class="me-row"><span class="grow"><small>${esc(t("me_no_kids"))}</small></span></div></div>${newsGroup(ctx)}</div>`;
  const notes = (S.data.myNotes || []).filter((n) => n.student_id === c.id);
  const b = bookForCourse({ name: c.course, level: c.course_level, language: c.language }); const bs = b ? bookStats(c.book, b) : null;
  const today = todayISO();
  return `<div class="page me-page">${head}
    <div class="me-cards" data-scroll="mecards">${cards.map((x) => card(ctx, x, flips[x.id], false)).join("")}</div>
    ${cards.length > 1 ? `<div class="me-dots">${cards.map((x, k) => `<button class="${k === i ? "on" : ""}" data-act="meKid" data-k="${k}" aria-label="${esc(x.name)}">${esc(x.name.split(" ")[0])}</button>`).join("")}</div>` : ""}
    ${placementBanner(ctx)}
    <div class="me-hd">${esc(c.name.split(" ")[0])} · ${esc(t("me_this_week"))}</div>
    <div class="me-group">
      ${classRow(ctx, c)}
      ${bs ? row("book", "#007aff", esc(t("me_book")), `<span dir="ltr">Deutsch in Dakhla ${esc(b.level)}</span> · ${esc(t("wb_child_done", { n: bs.done }))}`, `<span class="me-prog"><i style="width:${bs.pct}%"></i></span>`) : ""}
      ${levelRow(ctx, c)}
    </div>
    ${notes.length ? `<div class="me-hd">${esc(t("me_from_teacher"))}</div><div class="me-group">${noteRow(ctx, notes)}</div>` : ""}
    ${giftsGroup(ctx, S.data.myGifts)}
    <div class="me-hd">${esc(t("me_payments"))}</div>
    <div class="me-group">${cards.map((x) => { const paid = x.next_payday && x.next_payday > today; const soon = !paid || (new Date(x.next_payday) - new Date(today)) / 864e5 <= 5;
      return row("wallet", soon ? "#ff9500" : "#8e8e93", `${esc(x.name.split(" ")[0])} · ${esc(paid ? t("me_paid_until", { d: fmtDate(x.next_payday) }) : t("me_pay_due", { d: fmtDate(x.next_payday) }))}`, x.monthly_fee ? `${esc(String(Math.round(x.monthly_fee)))} DH / ${esc(t("me_month"))}` : ""); }).join("")}</div>
    ${newsGroup(ctx)}
  </div>`;
}

export const actions = {
  meFlip(ctx, el) { const f = (ctx.S.ui.meFlip ||= {}); f[el.dataset.id] = !f[el.dataset.id]; const k = (ctx.S.data.myCards || []).findIndex((x) => x.id === el.dataset.id); if (k >= 0 && ctx.S.me.role === "parent") ctx.S.ui.meKid = k; ctx.render(); },
  meKid(ctx, el) { ctx.S.ui.meKid = Number(el.dataset.k); ctx.render(); const cs = document.querySelectorAll(".me-cards .me-pass"); cs[ctx.S.ui.meKid]?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); },
  meBook(ctx) { ctx.go("book"); },
  meNotes(ctx) { ctx.S.ui.schoolTab = "progress"; ctx.go("school"); },
};
export { myBooks };
