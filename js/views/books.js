// Aufgaben zu den Büchern "Deutsch in Dakhla" (Teil von "Lernen"). Das Buch selbst ist nicht in der App.
import { esc, icon, shuffle, speak, confetti, toast } from "../ui.js";
import { lang } from "../i18n.js";
import { AUDIO, TRACKS } from "../book-audio.js";

// Hören: echte Datei, wenn vorhanden, sonst Sprachausgabe. Beim Weiterblättern immer anhalten.
let player = null;
document.addEventListener("play", (e) => { document.querySelectorAll("audio.book-audio").forEach((a) => { if (a !== e.target) a.pause(); }); if (e.target.matches?.("audio.book-audio")) stopAudio(); }, true);
function stopAudio() { if (player) { player.pause(); player = null; } try { speechSynthesis.cancel(); } catch (e) { /* egal */ } }
function playAudio(key, text) {
  stopAudio(); const url = AUDIO[key];
  if (!url) { if (text) speak(text, "de"); return; }
  const a = new Audio(url); player = a; a.play().catch(() => { if (player === a && text) speak(text, "de"); });
}

const SHELVES = [{ id: "a1", label: "A1", load: () => import("../book-a1.js").then((m) => m.BOOK_A1) }, { id: "a12", label: "A1.2", load: () => import("../book-a12.js").then((m) => m.BOOK_A12) }];
const BOOKS = {};
const key = (b, n, set) => `book:${b}:${n}:${set}`;
const starsOf = (ctx, k) => ctx.S.data.progress?.lessons?.[k] || 0;
const norm = (v) => String(v || "").trim().replace(/[.!?,;:]+$/, "").replace(/\s+/g, " ").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
const stars = (n, size) => `<span class="stars">${[1, 2, 3].map((x) => `<i class="${x <= n ? "on" : ""}">${icon("star", size)}</i>`).join("")}</span>`;

export function bookCard(ctx) {
  const { t } = ctx;
  return `<section class="card stack book-card">
    <h3>${icon("book", 20)} ${esc(t("bk_title"))}</h3>
    <p class="muted small">${esc(t("bk_hint"))}</p>
    <div class="ex-levels">${SHELVES.map((b) => `<button class="ex-level" data-act="bkOpen" data-k="${b.id}"><b dir="ltr">${b.label}</b></button>`).join("")}</div>
  </section>`;
}

const lessonTitle = (l) => lang() === "ar" && l.ar ? l.ar : l.title;

function lessonList(ctx, b) {
  const { t } = ctx;
  return `<div class="page learn book">
    <button class="link-btn" data-act="bkBack">${icon("back", 16, "flip")} ${esc(t("bk_back"))}</button>
    <h1 class="page-title">${icon("book", 24)} <span dir="ltr">Deutsch in Dakhla ${esc(b.title)}</span></h1>
    <div class="card pay-list">${b.lessons.map((l) => {
      const done = l.sets.filter((s) => starsOf(ctx, key(b.id, l.n, s.id))).length;
      return `<button class="book-row" data-act="bkLesson" data-n="${l.n}"><span class="book-n">${l.n}</span><span class="grow"><b dir="auto">${esc(lessonTitle(l))}</b><small class="muted">${esc(t("bk_done", { a: done, b: l.sets.length }))}</small></span>${icon("back", 16, "fwd")}</button>`;
    }).join("")}</div>
  </div>`;
}

function setList(ctx, b, l) {
  const { t } = ctx;
  return `<div class="page learn book">
    <button class="link-btn" data-act="bkLesson" data-n="">${icon("back", 16, "flip")} ${esc(t("bk_back"))}</button>
    <h1 class="page-title">${esc(t("bk_lesson", { n: l.n }))}</h1>
    <p class="muted" dir="auto">${esc(lessonTitle(l))}</p>
    ${[["KB", "bk_kb"], ["AB", "bk_ab"]].map(([p, label]) => { const list = l.sets.filter((s) => s.id.startsWith(p)); return list.length ? `<h3 class="desk-h">${esc(t(label))}</h3><div class="card pay-list">${list.map((s) => `<button class="book-row" data-act="bkStart" data-k="${esc(s.id)}"><span class="grow"><b dir="ltr">${esc(s.title)}</b><small class="muted">${esc(t("bk_tasks", { n: s.tasks.length }))}</small></span>${stars(starsOf(ctx, key(b.id, l.n, s.id)), 14)}</button>`).join("")}</div>` : ""; }).join("")}
    ${(TRACKS[b.id]?.[l.n] || []).length ? `<h3 class="desk-h">${icon("speaker", 18)} ${esc(t("bk_tracks"))}</h3><div class="card pay-list">${TRACKS[b.id][l.n].map((x) => `<div class="book-track"><b dir="ltr"><small class="muted">${esc(x.ref)}</small> ${esc(x.t)}</b><audio class="book-audio" controls preload="none" src="${esc(x.u)}"></audio></div>`).join("")}</div>` : ""}
  </div>`;
}

function prep(task) {
  const q = { ...task };
  if (q.t === "c") q.opts = shuffle(q.o.map((o, i) => ({ o, right: i === q.a })));
  if (q.t === "o") q.bank = shuffle(q.a.split(/\s+/));
  if (q.t === "m") q.right = shuffle(q.pairs.map((p, i) => i));
  return q;
}

function run(ctx) {
  const { t, S } = ctx; const x = S.ui.bookRun;
  if (x.finished) {
    const next = nextSet(S.ui.book, S.ui.bookLesson, x.set);
    return `<div class="game end">
      <h1>${esc(scored(x) ? t("bk_result", { a: x.ok, b: scored(x) }) : t("lesson_done"))}</h1>
      <div class="end-stats">${stars(x.stars, 26)}</div>
      ${x.wrong.length ? `<div class="card stack book-wrong" dir="ltr">${x.wrong.map((w) => `<div class="ex-rev"><span>${esc(w.q)}</span><small class="good">✓ ${esc(w.a)}</small></div>`).join("")}</div>` : ""}
      <div class="row wrap">${next ? `<button class="btn big green-btn" data-act="bkStart" data-k="${esc(next.id)}">${esc(t("bk_next_set"))}</button>` : ""}<button class="btn big ${next ? "ghost" : "green-btn"}" data-act="bkExit">${esc(t("continue"))}</button></div>
    </div>`;
  }
  const q = x.tasks[x.i]; const st = x.status; let body = ""; const T = BOOKS[S.ui.book].texts || {};
  const head = `${q.ref || q.i ? `<p class="book-i" dir="ltr">${q.ref ? `<b>${esc(q.ref)}</b> ` : ""}${esc(q.i || "")}</p>` : ""}${q.say && T[q.say] ? `<div class="row wrap"><button class="btn ghost book-say" data-act="bkSay">${icon("speaker", 18)} ${esc(t("bk_listen"))}</button>${q.ctx ? "" : `<button class="btn ghost book-say" data-act="bkShowText">${esc(t("bk_show_text"))}</button>`}</div>${x.showText && !q.ctx ? `<div class="ex-read book-ctx" dir="ltr">${esc(T[q.say])}</div>` : ""}` : ""}${q.ctx && T[q.ctx] ? `<div class="ex-read book-ctx" dir="ltr">${esc(T[q.ctx])}</div>` : ""}`;
  if (q.t === "w") body = `<div class="g-card"><b dir="ltr">${esc(q.q)}</b></div><textarea id="bk-write" class="book-write" data-p rows="5" dir="ltr" placeholder="${esc(t("bk_write_ph"))}"></textarea>`;
  if (q.t === "s") body = `<div class="g-card"><b dir="ltr">${esc(q.q)}</b></div>`;
  if (q.t === "c") body = `<div class="g-card"><b dir="ltr">${esc(q.q)}</b></div><div class="g-opts">${q.opts.map((o, i) => `<button class="g-opt ${x.sel === i ? "sel" : ""} ${st && o.right ? "right" : ""} ${st === "bad" && x.sel === i ? "wrong" : ""}" data-act="bkPick" data-i="${i}" ${st ? "disabled" : ""} dir="ltr">${esc(o.o)}</button>`).join("")}</div>`;
  if (q.t === "g") body = `<div class="g-card"><b dir="ltr">${esc(q.q)}</b></div><form data-form="bkCheck"><input id="bk-gap" class="book-gap" data-p dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" ${st ? "disabled" : ""}></form>`;
  if (q.t === "o") body = `${q.q ? `<div class="g-card"><b dir="auto">${esc(q.q)}</b></div>` : ""}<div class="g-line" dir="ltr">${x.chosen.map((bi, pos) => `<button class="g-word" data-act="bkUnword" data-i="${pos}" ${st ? "disabled" : ""}>${esc(q.bank[bi])}</button>`).join("") || "&nbsp;"}</div><div class="g-bank" dir="ltr">${q.bank.map((w, bi) => `<button class="g-word ${x.chosen.includes(bi) ? "used" : ""}" data-act="bkWord" data-i="${bi}" ${x.chosen.includes(bi) || st ? "disabled" : ""}>${esc(w)}</button>`).join("")}</div>`;
  if (q.t === "m") { const P = x.match; body = `${q.q ? `<div class="g-card"><b dir="ltr">${esc(q.q)}</b></div>` : ""}<div class="g-pairs" dir="ltr"><div>${q.pairs.map((p, i) => `<button class="g-opt ${P.done.includes(i) ? "matched" : ""} ${P.left === i ? "sel" : ""} ${P.bad?.[0] === i ? "wrong" : ""}" data-act="bkL" data-i="${i}" ${P.done.includes(i) ? "disabled" : ""}>${esc(p[0])}</button>`).join("")}</div><div>${q.right.map((i) => `<button class="g-opt ${P.done.includes(i) ? "matched" : ""} ${P.bad?.[1] === i ? "wrong" : ""}" data-act="bkR" data-i="${i}" ${P.done.includes(i) ? "disabled" : ""}>${esc(q.pairs[i][1])}</button>`).join("")}</div></div>`; }
  const open = q.t === "w" || q.t === "s"; const noModel = open && !q.model; const can = q.t === "c" ? x.sel != null : q.t === "o" ? x.chosen.length > 0 : q.t === "g" || open;
  return `<div class="game">
    <div class="g-top"><button class="icon-btn" data-act="bkExit" aria-label="${esc(t("quit"))}">${icon("close", 26)}</button><div class="g-progress"><i style="width:${Math.round(x.i / x.tasks.length * 100)}%"></i></div><span class="muted small" dir="ltr">${x.i + 1}/${x.tasks.length}</span></div>
    <div class="g-body"><h2 class="g-prompt">${esc(t("bk_" + q.t))}</h2>${head}${body}</div>
    <div class="g-foot ${st || ""}">
      ${st === "model" ? `<div class="g-feedback book-model"><b>${esc(t("bk_model"))}</b>${q.model ? `<span dir="ltr">${esc(q.model)}</span>` : ""}</div><button class="btn big green-btn" data-act="bkNext">${esc(t("continue"))}</button>`
      : st ? `<div class="g-feedback">${st === "ok" ? `${icon("check", 26)} <b>${esc(t("g_right"))}</b>` : `<b>${esc(t("g_wrong"))}</b> <span dir="ltr">${esc(answerText(q))}</span>`}</div><button class="btn big ${st === "ok" ? "green-btn" : "red"}" data-act="bkNext">${esc(t("continue"))}</button>`
      : q.t === "m" ? `<span class="muted">${esc(t("g_pairs_hint"))}</span>` : noModel ? `<button class="btn big green-btn" data-act="bkNext">${esc(t("continue"))}</button>` : `<button class="btn big green-btn" data-act="bkCheck" ${can ? "" : "disabled"}>${esc(open ? t("bk_show_model") : t("check"))}</button>`}
    </div>
  </div>`;
}

const scored = (x) => x.tasks.filter((q) => q.t !== "w" && q.t !== "s").length;
const answerText = (q) => q.t === "c" ? q.o[q.a] : q.t === "g" ? q.a[0] : q.t === "o" ? q.a : q.pairs.map((p) => p.join(" – ")).join(", ");
function nextSet(bookId, n, setId) { const l = BOOKS[bookId].lessons.find((y) => y.n === n); const i = l.sets.findIndex((s) => s.id === setId); return l.sets[i + 1] || null; }

export function bookHtml(ctx) {
  const { S } = ctx; const b = BOOKS[S.ui.book];
  if (S.ui.bookRun) return run(ctx);
  const l = S.ui.bookLesson != null ? b.lessons.find((y) => y.n === S.ui.bookLesson) : null;
  return l ? setList(ctx, b, l) : lessonList(ctx, b);
}

function miss(x, q) { x.wrong.push({ q: q.t === "g" || q.t === "c" ? q.q : q.t === "o" ? (q.q || "…") : (q.q || "…"), a: answerText(q) }); x.bad = true; }

export const bookActions = {
  async bkOpen(ctx, el) {
    const b = SHELVES.find((y) => y.id === el.dataset.k);
    try { BOOKS[b.id] ||= await b.load(); } catch (e) { toast(ctx.t("err_generic"), "bad"); return; }
    ctx.S.ui.book = b.id; ctx.S.ui.bookLesson = null; window.scrollTo(0, 0); ctx.render();
  },
  bkBack(ctx) { ctx.S.ui.book = null; ctx.render(); window.scrollTo(0, 0); },
  bkLesson(ctx, el) { ctx.S.ui.bookLesson = el.dataset.n ? Number(el.dataset.n) : null; window.scrollTo(0, 0); ctx.render(); },
  bkStart(ctx, el) {
    const b = BOOKS[ctx.S.ui.book]; const l = b.lessons.find((y) => y.n === ctx.S.ui.bookLesson); const set = l.sets.find((s) => s.id === el.dataset.k);
    ctx.S.ui.bookRun = { set: set.id, tasks: set.tasks.map(prep), i: 0, ok: 0, sel: null, status: null, chosen: [], match: { left: null, done: [], bad: null }, wrong: [], bad: false };
    const g = document.getElementById("bk-gap"); if (g) g.value = ""; window.scrollTo(0, 0); ctx.render();
  },
  bkSay(ctx) { const x = ctx.S.ui.bookRun; const q = x.tasks[x.i]; const text = BOOKS[ctx.S.ui.book].texts?.[q.say]; playAudio(q.say, text); },
  bkShowText(ctx) { const x = ctx.S.ui.bookRun; x.showText = !x.showText; ctx.render(); },
  bkPick(ctx, el) { const x = ctx.S.ui.bookRun; if (!x.status) { x.sel = Number(el.dataset.i); ctx.render(); } },
  bkWord(ctx, el) { const x = ctx.S.ui.bookRun; const i = Number(el.dataset.i); if (!x.chosen.includes(i)) x.chosen.push(i); ctx.render(); },
  bkUnword(ctx, el) { ctx.S.ui.bookRun.chosen.splice(Number(el.dataset.i), 1); ctx.render(); },
  bkCheck(ctx) {
    const x = ctx.S.ui.bookRun; const q = x.tasks[x.i]; let ok = false;
    if (x.status) return;
    if (q.t === "w" || q.t === "s") { x.status = "model"; ctx.render(); return; }
    if (q.t === "g" && !document.getElementById("bk-gap")?.value.trim()) { document.getElementById("bk-gap")?.focus(); return; }
    if (q.t === "c") ok = q.opts[x.sel]?.right;
    if (q.t === "g") ok = q.a.some((a) => norm(a) === norm(document.getElementById("bk-gap")?.value));
    if (q.t === "o") ok = norm(x.chosen.map((i) => q.bank[i]).join(" ")) === norm(q.a);
    x.status = ok ? "ok" : "bad"; if (!ok) miss(x, q); else if (q.t !== "m") speak(q.t === "o" ? q.a : q.t === "c" ? q.o[q.a] : q.a[0], "de");
    ctx.render();
  },
  bkL(ctx, el) { const x = ctx.S.ui.bookRun; x.match.left = Number(el.dataset.i); x.match.bad = null; ctx.render(); },
  bkR(ctx, el) {
    const x = ctx.S.ui.bookRun; const P = x.match; const r = Number(el.dataset.i); if (P.left == null) return;
    if (P.left === r) { P.done.push(r); P.left = null; if (P.done.length === x.tasks[x.i].pairs.length) x.status = "ok"; }
    else { if (!x.bad) miss(x, x.tasks[x.i]); P.bad = [P.left, r]; P.left = null; setTimeout(() => { if (x.match === P) { P.bad = null; ctx.render(); } }, 600); }
    ctx.render();
  },
  async bkNext(ctx) {
    stopAudio();
    const { S } = ctx; const x = S.ui.bookRun; const was = x.tasks[x.i]; if (!x.bad && was.t !== "w" && was.t !== "s") x.ok++;
    const wr = document.getElementById("bk-write"); if (wr) wr.value = "";
    x.i++; x.showText = false; x.sel = null; x.status = null; x.chosen = []; x.bad = false; x.match = { left: null, done: [], bad: null };
    const g = document.getElementById("bk-gap"); if (g) { g.value = ""; g.disabled = false; }
    if (x.i < x.tasks.length) { ctx.render(); return; }
    const pct = scored(x) ? x.ok / scored(x) : 1; x.finished = true; x.stars = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.4 ? 1 : 0;
    ctx.render(); if (pct >= 0.7) confetti();
    if (x.stars) try { S.data.progress = await ctx.api.addXp(5 + x.stars * 3, key(S.ui.book, S.ui.bookLesson, x.set), x.stars); ctx.render(); } catch (e) { toast(ctx.t("err_generic"), "bad"); }
  },
  bkExit(ctx) { stopAudio(); ctx.S.ui.bookRun = null; ctx.render(); window.scrollTo(0, 0); },
};
