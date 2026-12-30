// Lernspiele wie bei Duolingo: Lernpfad, Übungen, Herzen, XP, Serien, Rangliste
import { esc, icon, avatar, shuffle, speak, confetti, toast } from "../ui.js";
import { examHtml, examActions } from "./exams.js";
import { boardHtml, boardActions, boardName } from "./board.js";
import { FLAG } from "../flags.js";
import { STAGES, ORDER, starsFor, stageDone, myPlace } from "../learn-stages.js";
import { bookHtml, bookActions } from "./books.js";
import { lang } from "../i18n.js";
import { UNITS, IDX, PIDX, TARGETS } from "../learn-data.js";
import { mascot } from "../mascot.js";
import { art } from "../learn-art.js";

const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* egal */ } } };

export function enter(ctx) {
  ctx.load("progress", () => ctx.api.progress());
  ctx.load("leaderboard", () => ctx.api.leaderboard());
  ctx.load("lessons", () => ctx.api.lessons());
  if (ctx.api.examHistory) ctx.load("examHist", () => ctx.api.examHistory());
  if (!ctx.isStaff() && ctx.api.classFeed) ctx.load("classFeed", () => ctx.api.classFeed());
  if (!ctx.isStaff() && ctx.pushStatus) ctx.pushStatus().then((s) => { ctx.S.ui.pushSt = s; ctx.render(); }).catch(() => {});
}

// ---------- Klasse heute (wer lernt gerade?) + lustige Hinweise ----------
const today = () => new Date().toISOString().slice(0, 10);
const ago = (ctx, at) => { const m = Math.max(0, Math.round((Date.now() - new Date(at)) / 6e4)); return m < 2 ? ctx.t("cf_now") : m < 60 ? ctx.t("cf_min", { n: m }) : ctx.t("cf_hour", { n: Math.round(m / 60) }); };
const isLive = (at) => at && Date.now() - new Date(at) < 15 * 6e4;
function classCard(ctx) {
  const { t, S } = ctx; const f = S.data.classFeed; if (!f || !(f.members || []).length) return "";
  const live = f.members.filter((m) => isLive(m.last_at)).length;
  return `<section class="card cf">
    <div class="cf-hd"><b>👥 ${esc(t("cf_title"))}</b>${live ? `<span class="cf-live"><i></i>${esc(t("cf_live", { n: live }))}</span>` : `<span class="muted small">${esc(t("cf_today", { n: f.members.length }))}</span>`}</div>
    <div class="cf-row">${f.members.slice(0, 8).map((m) => `<span class="cf-b ${isLive(m.last_at) ? "on" : ""}">${avatar(boardName(ctx, m), "student", 48, m.private && !String(m.avatar_url || "").startsWith("av:") ? null : m.avatar_url)}<small dir="auto">${esc(boardName(ctx, m).split(/\s+/)[0])}</small></span>`).join("")}</div>
    <div class="cf-feed">${(f.events || []).slice(0, 3).map((e) => `<div>${avatar(boardName(ctx, e), "student", 28, e.private && !String(e.avatar_url || "").startsWith("av:") ? null : e.avatar_url)}<span class="grow"><b dir="auto">${esc(boardName(ctx, e).split(/\s+/)[0])}</b> <span class="cf-xp" dir="ltr">+${e.xp} XP</span>${e.streak > 2 ? ` · 🔥 ${esc(t("cf_streak", { n: e.streak }))}` : ""}</span><time>${esc(ago(ctx, e.created_at))}</time></div>`).join("")}</div>
    <button class="btn cf-go" style="display:none" data-act="lnClassBoard">🏆 ${esc(t("cf_board"))}</button>
  </section>`;
}
// Ein lustiger Hinweis pro Tag (für alle, auch ohne Benachrichtigungen)
function nudge(ctx) {
  const { t, S } = ctx; if (ctx.isStaff() || LS.get("glc-nudge") === today()) return "";
  const p = S.data.progress || {}; const f = S.data.classFeed; const xpToday = p.today_xp || 0;
  const mine = new Set(S.myCourses || []);
  const rows = (S.data.leaderboard || []).filter((r) => r.xp > 0 && (r.user_id === S.me.id || (r.courses || []).some((c) => mine.has(c))));
  const i = rows.findIndex((r) => r.user_id === S.me.id); const above = i > 0 ? rows[i - 1] : null;
  const played = (f?.members || []).filter((m) => m.today_xp > 0).length;
  let msg = null;
  if (p.streak > 1 && !xpToday) msg = t("nudge_streak", { n: p.streak });
  else if (above && above.xp - rows[i].xp <= 40) msg = t("nudge_pass", { n: boardName(ctx, above).split(/\s+/)[0], x: above.xp - rows[i].xp + 1 });
  else if (played && !xpToday) msg = t("nudge_bread", { n: played });
  else if (i === 0 && rows.length > 1) msg = t("nudge_first");
  else if (xpToday && xpToday < GOAL) msg = t("nudge_goal", { x: GOAL - xpToday });
  else if (!xpToday) msg = t("nudge_camel");
  if (!msg) return "";
  return `<div class="nudge" role="status"><span class="grow">${esc(msg)}</span><button class="icon-btn subtle" data-act="nudgeOff" aria-label="${esc(t("close"))}">${icon("close", 16)}</button></div>`;
}
// Benachrichtigungen erlauben – einmal freundlich fragen
function pushAsk(ctx) {
  const { t, S } = ctx; if (ctx.isStaff() || !["off", "demo"].includes(S.ui.pushSt) || LS.get("glc-push-ask") === "no") return "";
  return `<div class="push-ask"><span class="pa-ic">🐪</span><span class="grow"><b>${esc(t("push_ask"))}</b><small>${esc(t("push_ask_sub"))}</small></span>
    <span class="row"><button class="btn sm" data-act="pushAskYes">${esc(t("push_ask_yes"))}</button><button class="link-btn small" data-act="pushAskNo">${esc(t("push_ask_no"))}</button></span></div>`;
}
// Jede Person lernt nur die Sprache(n) ihrer eigenen Gruppe; das Personal sieht alle.
const langOf = (c) => { const x = `${c?.language || ""} ${c?.name || ""}`; return /deutsch|german|allemand|ألمان/i.test(x) ? "de" : /engl|anglais|إنجليز/i.test(x) ? "en" : /fran|french|فرنس/i.test(x) ? "fr" : null; };
const ALL = ["de", "en", "fr"];
function myLangs(ctx) {
  if (ctx.isStaff()) return ALL;
  const l = [...new Set(ctx.S.courses.filter((c) => ctx.S.myCourses.includes(c.id)).map(langOf).filter(Boolean))];
  return l.length ? ALL.filter((k) => l.includes(k)) : ALL;
}
const target = (ctx) => { const ok = myLangs(ctx); const tg = ctx.S.ui.learnLang || LS.get("glc-learn"); return ok.includes(tg) ? tg : ok[0]; };
const baseFor = (tg) => { const b = lang(); return b === tg ? (tg === "ar" ? "en" : "ar") : b; };
const uname = (u) => u.name[["de", "en", "fr", "ar"].indexOf(lang())] || u.name[0];

// ---------- Ton ----------
let ac;
function tone(ok) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain(); o.connect(g); g.connect(ac.destination);
    const t0 = ac.currentTime; o.type = "sine";
    if (ok) { o.frequency.setValueAtTime(660, t0); o.frequency.setValueAtTime(880, t0 + 0.09); } else { o.frequency.setValueAtTime(220, t0); o.frequency.setValueAtTime(180, t0 + 0.12); }
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.2, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
    o.start(t0); o.stop(t0 + 0.32);
  } catch (e) { /* kein Ton */ }
}

// ---------- Lektion bauen ----------
function makeLesson(src) {
  const items = shuffle(src.items).slice(0, 8);
  const opts = (it, key) => shuffle([it[key], ...shuffle([...new Set(src.items.map((x) => x[key]).filter((v) => v !== it[key]))]).slice(0, 3)]);
  const qs = [];
  items.slice(0, 3).forEach((it) => qs.push({ type: "pick", it, opts: opts(it, "t"), answer: it.t }));
  if (src.items.length >= 4) qs.push({ type: "pairs", pairs: shuffle(src.items).slice(0, 4) });
  items.slice(3, 6).forEach((it) => qs.push({ type: "rev", it, opts: opts(it, "m"), answer: it.t && it.m }));
  shuffle(src.phrases || []).slice(0, 2).forEach((ph) => {
    const tokens = ph.t.split(/\s+/);
    const others = shuffle((src.phrases || []).filter((x) => x !== ph).flatMap((x) => x.t.split(/\s+/)).filter((w) => !tokens.includes(w))).slice(0, 2);
    qs.push({ type: "order", ph, bank: shuffle([...tokens, ...others]), answer: tokens.join(" ") });
  });
  items.slice(6, 8).forEach((it) => qs.push({ type: "pick", it, opts: opts(it, "t"), answer: it.t }));
  qs.forEach((q) => { if (q.type === "rev") q.answer = q.it.m; });
  return qs;
}
function unitSource(u, tg, base) {
  return { items: u.words.map((w) => ({ e: w[0], t: w[IDX[tg]], m: w[IDX[base]] })), phrases: u.phrases.map((p) => ({ t: p[PIDX[tg]], m: p[PIDX[base]] })) };
}

// ---------- Startseite ----------
const GOAL = 20; // Tagesziel in XP (etwa 2 Lektionen)
const IMG = (id) => `assets/learn/lektionen/${id}.webp`;
const sname = (st) => st.n[["de", "en", "fr", "ar"].indexOf(lang())] || st.n[0];
// Kinder-Stil: automatisch für Kinder; das Personal kann zum Anschauen umschalten
const kidsStyle = (ctx) => ctx.isStaff() ? ctx.S.ui.lnKids === true : ctx.S.ui.lnKids ?? !!ctx.S.data.progress?.kid;

function timeline(ctx, st, tg, prog, curId, kids) {
  const { t, isStaff } = ctx;
  const order = ORDER.map((u) => u.id); const curPos = curId ? order.indexOf(curId) : order.length;
  return `<div class="ln-tl ${kids ? "kids" : ""}">${st.u.map((id, i) => {
    const u = UNITS.find((x) => x.id === id); const s = starsFor(prog, tg, id); const pos = order.indexOf(id);
    const state = s ? "done" : id === curId ? "now" : pos < curPos ? "open" : "lock";
    const canGo = state !== "lock" || isStaff();
    const right = kids
      ? state === "now" ? `<span class="ln-go">▶ ${esc(t("ln_go_kids"))}</span>` : state === "lock" ? `<span class="ln-lk">${icon("lock", 20)}</span>` : s === 3 ? `<img class="ln-med" src="assets/learn/rang/medal1.webp" alt="">` : ""
      : state === "now" || state === "open" ? `<span class="ln-go">${esc(t("start"))}</span>` : s ? `<span class="ln-ok">${icon("check", 14)} ${s}/3</span>` : "";
    const sub = kids
      ? (s ? `<span class="stars">${[1, 2, 3].map((n) => `<i class="${n <= s ? "on" : ""}">${icon("star", 14)}</i>`).join("")}</span>` : state === "now" ? `<small>${esc(t("ln_two_min"))}</small>` : "")
      : `<small>${state === "now" ? esc(t("ln_two_min")) + " · " : ""}${esc(t("ln_words", { n: u.words.length }))}</small>`;
    return `<button class="ln-it ${state} c${i % 5}" data-act="startUnit" data-id="${id}" ${canGo ? "" : "disabled"} aria-label="${esc(uname(u))}">
      ${kids && state === "now" ? `<img class="ln-camel" src="assets/learn/kamel.webp" alt="">` : ""}
      <span class="ln-ic"><img src="${IMG(id)}" alt="" loading="lazy"></span>
      <span class="grow"><b>${esc(uname(u))}</b>${sub}</span>${right}
    </button>`; }).join("")}</div>`;
}

function home(ctx) {
  const { t, S, isStaff } = ctx; const tg = target(ctx);
  const prog = S.data.progress || { xp: 0, streak: 0, lessons: {} };
  const lb = S.data.leaderboard || []; const place = myPlace(lb, S.me.id);
  const cur = ORDER.find((u) => !starsFor(prog, tg, u.id));
  const curStage = cur ? STAGES.findIndex((s) => s.u.includes(cur.id)) : STAGES.length - 1;
  const si = S.ui.lnStage ?? curStage; const st = STAGES[si];
  const doneIn = (x) => x.u.filter((id) => starsFor(prog, tg, id)).length;
  const kids = kidsStyle(ctx);
  const lessons = (S.data.lessons || []).filter((l) => l.target_lang === tg);
  const first = String(S.me.display_name || "").replace(/\(.*?\)/g, "").trim().split(/\s+/)[0];
  const greet = prog.streak > 1 ? t("learn_streak_msg", { n: prog.streak }) : t("learn_hello");
  const cs = STAGES[curStage]; const csDone = doneIn(cs);
  const starSum = st.u.reduce((a, id) => a + starsFor(prog, tg, id), 0);
  const top = lb.filter((r) => !!r.kid === kids)[0];
  return `
  <div class="page learn ln">
    <div class="ln-hero">
      <div class="ln-top">
        <div class="ln-ring" style="--p:${Math.min(100, Math.round((prog.today_xp || 0) / GOAL * 100))}%"><div><b>${prog.today_xp || 0}</b><small>${esc(t("ln_of_xp", { n: GOAL }))}</small></div></div>
        <div class="grow"><h1>${esc(t("ln_hi", { n: first }))}</h1><p>${esc((prog.today_xp || 0) >= GOAL ? t("ln_goal_done") : t("ln_goal_left", { n: GOAL - (prog.today_xp || 0) }))}</p></div>
        <img class="ln-mascot" src="assets/learn/kamel.webp" alt="">
      </div>
      <div class="ln-week">${t("ln_wdays").split(",").map((d, i) => { const today = i === (new Date().getDay() + 6) % 7; const on = (prog.week || [])[i]; return `<span class="${on ? "on" : ""} ${today && !on ? "today" : ""}"><i>${on ? icon("check", 16) : today ? icon("flame", 16) : "·"}</i>${esc(d)}</span>`; }).join("")}</div>
    </div>
    ${nudge(ctx)}
    ${myLangs(ctx).length < 2 ? "" : `<div class="ln-langs" role="tablist" aria-label="${esc(t("i_learn"))}">
      ${TARGETS.filter(([k]) => myLangs(ctx).includes(k)).map(([k, n]) => `<button role="tab" aria-selected="${tg === k}" class="ln-lang ${tg === k ? "on" : ""}" data-act="learnLang" data-k="${k}" dir="ltr">${FLAG[k]}<b>${esc(n)}</b></button>`).join("")}
    </div>`}
    ${isStaff() ? `<div class="ln-preview"><small class="muted">${esc(t("ln_preview"))}</small><div class="seg">${[[false, "ln_adults"], [true, "ln_kids"]].map(([v, l]) => `<button class="${kids === v ? "on" : ""}" data-act="lnKids" data-v="${v}">${esc(t(l))}</button>`).join("")}</div></div>` : ""}

    <button class="ln-cont" data-act="startUnit" data-id="${esc((cur || ORDER[0]).id)}">
      <span class="ph"><b>▶ ${esc(t(cur ? "ln_continue" : "ln_again"))}</b></span>
      <span class="in">
        <small>${esc(t("ln_path"))} · ${esc(sname(cs))} · ${esc(t("ln_stage_n", { a: curStage + 1, b: STAGES.length }))}</small>
        <h2>${esc(cur ? uname(cur) : t("ln_all_done"))}</h2>
        <span class="ln-bar"><i style="width:${Math.round(csDone / cs.u.length * 100)}%"></i></span>
        <small>${esc(t("ln_done_of", { a: csDone, b: cs.u.length }))}</small>
        <span class="ln-gobtn">▶ ${esc(t("ln_go"))}</span>
      </span>
    </button>

    ${classCard(ctx)}${pushAsk(ctx)}
    <section class="card ln-path ${kids ? "kids" : ""}">
      <div class="ln-stages">${STAGES.map((x, i) => `<button class="${i === si ? "on" : ""} ${stageDone(prog, tg, x) ? "done" : ""}" data-act="lnStage" data-i="${i}">${stageDone(prog, tg, x) ? icon("check", 14) : `<i>${i + 1}</i>`} ${esc(sname(x))}</button>`).join("")}</div>
      <div class="ln-head">
        ${kids ? `<img class="ln-k" src="assets/learn/kamel.webp" alt="">` : `<img src="${IMG("path")}" alt="">`}
        <span class="grow"><h2>${esc(kids ? t("ln_kids_hi", { n: first }) : sname(st))}</h2><small>${esc(kids ? t("ln_done_of", { a: doneIn(st), b: st.u.length }) : t("ln_stage_n", { a: si + 1, b: STAGES.length }))}</small></span>
        ${kids ? `<span class="ln-starsum">${icon("star", 16)} ${starSum}</span>` : `<b class="ln-pc" dir="ltr">${doneIn(st)}/${st.u.length}</b>`}
      </div>
      ${kids ? "" : `<span class="ln-bar thin"><i style="width:${Math.round(doneIn(st) / st.u.length * 100)}%"></i></span>`}
      ${timeline(ctx, st, tg, prog, cur?.id, kids)}
      ${kids ? `<div class="ln-prize">${stageDone(prog, tg, st) ? `<img src="assets/learn/rang/medal1.webp" alt="">${esc(t("ln_prize_won", { s: sname(st) }))}` : `${icon("gift", 26)} ${esc(t("ln_prize", { s: sname(st) }))}`}</div>`
        : si < STAGES.length - 1 ? `<p class="ln-next">${esc(t("ln_next", { n: si + 2, s: sname(STAGES[si + 1]) }))}</p>` : ""}
    </section>

    <button class="ln-board" style="display:none" data-act="lnBoard">
      <span class="ic-w"><img src="assets/learn/rang/trophy.webp" alt=""></span>
      <span class="grow"><b>${esc(t("lb_title"))}</b><small>${top ? esc(t("lb_leader", { n: boardName(ctx, top) })) : esc(t("no_leaderboard"))}</small></span>
      ${place ? `<span class="ln-myplace">#${place}</span>` : ""}${icon("back", 16, "fwd")}
    </button>

    <section class="card">
      <h2>${icon("book", 20)} ${esc(t("teacher_lessons"))}</h2>
      ${lessons.length ? `<div class="list">${lessons.map((l) => `<div class="item"><div class="grow"><b>${esc(l.title)}</b><small class="muted">${(l.pairs || []).length} ${esc(t("words"))} · ${esc(ctx.courseName(l.course_id))}</small></div><button class="btn" data-act="startCustom" data-id="${esc(l.id)}">${esc(t("start"))}</button>${isStaff() ? `<button class="icon-btn subtle" data-act="delLesson" data-id="${esc(l.id)}" aria-label="${esc(t("delete"))}">${icon("trash", 18)}</button>` : ""}</div>`).join("")}</div>` : `<p class="muted">${esc(t("no_teacher_lessons"))}</p>`}
      ${isStaff() ? (S.ui.lessonForm ? `
        <form class="stack" data-form="addLesson">
          <div class="grid3">
            <label for="ls-title">${esc(t("title"))}<input id="ls-title" data-p maxlength="80" required></label>
            <label for="ls-lang">${esc(t("language"))}<select id="ls-lang" data-p>${TARGETS.map(([k, n]) => `<option value="${k}" ${k === tg ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>
            <label for="ls-course">${esc(t("for"))}<select id="ls-course" data-p><option value="">${esc(t("all_courses"))}</option>${ctx.visibleCourses().map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}</select></label>
          </div>
          <label for="ls-pairs">${esc(t("word_pairs"))}<textarea id="ls-pairs" data-p rows="6" placeholder="der Apfel = التفاحة&#10;das Brot = الخبز&#10;…" required></textarea></label>
          <small class="muted">${esc(t("pairs_hint"))}</small>
          <div class="row"><button class="btn red" type="submit">${esc(t("save"))}</button><button type="button" class="btn ghost" data-act="lessonForm">${esc(t("cancel"))}</button></div>
        </form>` : `<button class="new-post-bar" data-act="lessonForm">${icon("plus", 20)} ${esc(t("new_lesson"))}</button>`) : ""}
    </section>
  </div>`;
}

// ---------- Spiel ----------
function game(ctx) {
  const { t, S } = ctx; const g = S.ui.game;
  if (g.finished) return `
    <div class="game end">
      ${mascot("cheer", 170)}
      <h1>${esc(t("lesson_done"))}</h1>
      <div class="end-stats"><span class="stat bolt">${icon("bolt", 24)}<b>+${g.xp}</b><small>XP</small></span><span class="stat trophy"><span class="stars big">${[1, 2, 3].map((n) => `<i class="${n <= g.stars ? "on" : ""}">${icon("star", 26)}</i>`).join("")}</span></span></div>
      <button class="btn big green-btn" data-act="gExit">${esc(t("continue"))}</button>
    </div>`;
  if (g.failed) return `
    <div class="game end">
      ${mascot("sad", 160)}
      <h1>${esc(t("lesson_fail"))}</h1>
      <div class="row"><button class="btn big" data-act="gAgain">${esc(t("try_again"))}</button><button class="btn big ghost" data-act="gExit">${esc(t("quit"))}</button></div>
    </div>`;
  const q = g.qs[g.i]; const pct = Math.round((g.i / g.qs.length) * 100);
  let body = "";
  if (q.type === "pick") body = `
    <h2 class="g-prompt">${esc(t("g_pick"))}</h2>
    <div class="g-card">${q.it.e ? `<span class="g-emoji">${art(q.it.e) || esc(q.it.e)}</span>` : ""}<b dir="auto">${esc(q.it.m)}</b></div>
    <div class="g-opts">${q.opts.map((o, i) => `<button class="g-opt ${g.sel === i ? "sel" : ""} ${g.status && o === q.answer ? "right" : ""} ${g.status === "bad" && g.sel === i ? "wrong" : ""}" data-act="gOpt" data-i="${i}" ${g.status ? "disabled" : ""} dir="auto">${esc(o)}</button>`).join("")}</div>`;
  if (q.type === "rev") body = `
    <h2 class="g-prompt">${esc(t("g_rev"))}</h2>
    <div class="g-card">${q.it.e ? `<span class="g-emoji">${art(q.it.e) || esc(q.it.e)}</span>` : ""}<b dir="auto">${esc(q.it.t)}</b><button class="icon-btn speak" data-act="gSpeak" aria-label="${esc(t("listen"))}">${icon("speaker", 24)}</button></div>
    <div class="g-opts">${q.opts.map((o, i) => `<button class="g-opt ${g.sel === i ? "sel" : ""} ${g.status && o === q.answer ? "right" : ""} ${g.status === "bad" && g.sel === i ? "wrong" : ""}" data-act="gOpt" data-i="${i}" ${g.status ? "disabled" : ""} dir="auto">${esc(o)}</button>`).join("")}</div>`;
  if (q.type === "pairs") {
    q.right = q.right || shuffle(q.pairs.map((p, i) => i)); const P = g.pairs;
    body = `
    <h2 class="g-prompt">${esc(t("g_pairs"))}</h2>
    <div class="g-pairs">
      <div>${q.pairs.map((p, i) => `<button class="g-opt ${P.done.includes(i) ? "matched" : ""} ${P.left === i ? "sel" : ""} ${P.bad && P.bad[0] === i ? "wrong" : ""}" data-act="gPairL" data-i="${i}" ${P.done.includes(i) ? "disabled" : ""} dir="auto">${esc(p.t)}</button>`).join("")}</div>
      <div>${q.right.map((i) => `<button class="g-opt ${P.done.includes(i) ? "matched" : ""} ${P.bad && P.bad[1] === i ? "wrong" : ""}" data-act="gPairR" data-i="${i}" ${P.done.includes(i) ? "disabled" : ""} dir="auto">${esc(q.pairs[i].m)}</button>`).join("")}</div>
    </div>`;
  }
  if (q.type === "order") {
    const ch = g.order.chosen;
    body = `
    <h2 class="g-prompt">${esc(t("g_order"))}</h2>
    <div class="g-say">${mascot("idle", 84)}<div class="speech" dir="auto">${esc(q.ph.m)}</div></div>
    <div class="g-line" dir="ltr">${ch.map((bi, pos) => `<button class="g-word" data-act="gUnword" data-i="${pos}" ${g.status ? "disabled" : ""}>${esc(q.bank[bi])}</button>`).join("") || "&nbsp;"}</div>
    <div class="g-bank" dir="ltr">${q.bank.map((w, bi) => `<button class="g-word ${ch.includes(bi) ? "used" : ""}" data-act="gWord" data-i="${bi}" ${ch.includes(bi) || g.status ? "disabled" : ""}>${esc(w)}</button>`).join("")}</div>`;
  }
  const canCheck = (q.type === "pick" || q.type === "rev") ? g.sel != null : q.type === "order" ? g.order.chosen.length > 0 : false;
  return `
  <div class="game">
    <div class="g-top">
      <button class="icon-btn" data-act="gExit" aria-label="${esc(t("quit"))}">${icon("close", 26)}</button>
      <div class="g-progress"><i style="width:${pct}%"></i></div>
      <span class="hearts">${icon("heart", 24)}<b>${g.hearts}</b></span>
    </div>
    <div class="g-body">${body}</div>
    <div class="g-foot ${g.status || ""}">
      ${g.status ? `<div class="g-feedback">${g.status === "ok" ? `${icon("check", 26)} <b>${esc(t("g_right"))}</b>` : `<b>${esc(t("g_wrong"))}</b> <span dir="auto">${esc(q.answer || "")}</span>`}</div>
        <button class="btn big ${g.status === "ok" ? "green-btn" : "red"}" data-act="gNext">${esc(t("continue"))}</button>`
        : q.type === "pairs" ? `<span class="muted">${esc(t("g_pairs_hint"))}</span>` : `<button class="btn big green-btn" data-act="gCheck" ${canCheck ? "" : "disabled"}>${esc(t("check"))}</button>`}
    </div>
  </div>`;
}

export function html(ctx) { return ctx.S.ui.board ? boardHtml(ctx) : ctx.S.ui.bookRun || ctx.S.ui.book ? bookHtml(ctx) : ctx.S.ui.exam ? examHtml(ctx) : ctx.S.ui.game ? game(ctx) : home(ctx); }

function startGame(ctx, key, title, src, tg) {
  if (src.items.length < 4) { toast(ctx.t("pairs_hint"), "bad"); return; }
  ctx.S.ui.game = { key, title, lang: tg, src, qs: makeLesson(src), i: 0, hearts: 3, mistakes: 0, sel: null, status: null, pairs: { left: null, done: [], bad: null }, order: { chosen: [] } };
  window.scrollTo(0, 0); ctx.render();
}
function resetQ(g) { g.sel = null; g.status = null; g.pairs = { left: null, done: [], bad: null }; g.order = { chosen: [] }; }
function wrong(ctx, g) { g.mistakes++; g.hearts--; tone(false); try { navigator.vibrate?.(80); } catch (e) { /* egal */ } }

export const actions = {
  ...examActions,
  ...bookActions,
  ...boardActions,
  lnStage(ctx, el) { ctx.S.ui.lnStage = Number(el.dataset.i); ctx.render(); },
  lnKids(ctx, el) { ctx.S.ui.lnKids = el.dataset.v === "true"; ctx.render(); },
  lnBoard(ctx) { ctx.S.ui.board = true; window.scrollTo(0, 0); ctx.render(); },
  lnClassBoard(ctx) { ctx.S.ui.lbTab = "group"; ctx.S.ui.board = true; window.scrollTo(0, 0); ctx.render(); },
  nudgeOff(ctx) { LS.set("glc-nudge", today()); ctx.render(); },
  async pushAskYes(ctx) {
    if (ctx.DEMO) { toast(ctx.t("push_on"), "ok"); LS.set("glc-push-ask", "no"); ctx.render(); return; }
    const s = await ctx.enablePush(); ctx.S.ui.pushSt = s; if (s === "on") toast(ctx.t("push_on"), "ok"); else LS.set("glc-push-ask", "no"); ctx.render();
  },
  pushAskNo(ctx) { LS.set("glc-push-ask", "no"); ctx.render(); },
  learnLang(ctx, el) { ctx.S.ui.lnStage = null; ctx.S.ui.learnLang = el.dataset.k; LS.set("glc-learn", el.dataset.k); ctx.render(); },
  startUnit(ctx, el) { const u = UNITS.find((x) => x.id === el.dataset.id); const tg = target(ctx); startGame(ctx, `${tg}:${u.id}`, uname(u), unitSource(u, tg, baseFor(tg)), tg); },
  startCustom(ctx, el) {
    const l = ctx.S.data.lessons.find((x) => x.id === el.dataset.id);
    startGame(ctx, `custom:${l.id}`, l.title, { items: (l.pairs || []).map((p) => ({ e: "", t: p.w, m: p.m })), phrases: [] }, l.target_lang);
  },
  lessonForm(ctx) { ctx.S.ui.lessonForm = !ctx.S.ui.lessonForm; ctx.render(); },
  async addLesson(ctx, f) {
    const v = (id) => f.querySelector("#" + id).value.trim();
    const pairs = v("ls-pairs").split("\n").map((l) => l.split("=")).filter((p) => p.length >= 2 && p[0].trim() && p[1].trim()).map((p) => ({ w: p[0].trim(), m: p.slice(1).join("=").trim() }));
    if (pairs.length < 4) { toast(ctx.t("pairs_hint"), "bad"); return; }
    await ctx.act(() => ctx.api.addLesson({ title: v("ls-title"), target_lang: v("ls-lang"), course_id: v("ls-course") || null, pairs }), ctx.t("saved"));
    f.querySelector("#ls-pairs").value = ""; f.querySelector("#ls-title").value = ""; ctx.S.ui.lessonForm = false;
    ctx.load("lessons", () => ctx.api.lessons());
  },
  async delLesson(ctx, el) { await ctx.act(() => ctx.api.deleteLesson(el.dataset.id), ctx.t("deleted")); ctx.load("lessons", () => ctx.api.lessons()); },

  gOpt(ctx, el) { const g = ctx.S.ui.game; if (g.status) return; g.sel = Number(el.dataset.i); ctx.render(); },
  gSpeak(ctx) { const g = ctx.S.ui.game; speak(g.qs[g.i].it.t, g.lang); },
  gWord(ctx, el) { const g = ctx.S.ui.game; const i = Number(el.dataset.i); if (!g.order.chosen.includes(i)) g.order.chosen.push(i); speak(g.qs[g.i].bank[i], g.lang); ctx.render(); },
  gUnword(ctx, el) { const g = ctx.S.ui.game; g.order.chosen.splice(Number(el.dataset.i), 1); ctx.render(); },
  gCheck(ctx) {
    const g = ctx.S.ui.game; const q = g.qs[g.i]; let ok = false;
    if (q.type === "pick" || q.type === "rev") ok = q.opts[g.sel] === q.answer;
    if (q.type === "order") ok = g.order.chosen.map((i) => q.bank[i]).join(" ").toLowerCase() === q.answer.toLowerCase();
    g.status = ok ? "ok" : "bad";
    if (ok) { tone(true); if (q.type !== "order") speak(q.type === "rev" ? q.it.t : q.answer, g.lang); } else wrong(ctx, g);
    ctx.render();
  },
  gPairL(ctx, el) { const g = ctx.S.ui.game; g.pairs.left = Number(el.dataset.i); g.pairs.bad = null; speak(g.qs[g.i].pairs[g.pairs.left].t, g.lang); ctx.render(); },
  gPairR(ctx, el) {
    const g = ctx.S.ui.game; const P = g.pairs; const r = Number(el.dataset.i);
    if (P.left == null) return;
    if (P.left === r) { P.done.push(r); P.left = null; tone(true); if (P.done.length === g.qs[g.i].pairs.length) g.status = "ok"; }
    else { P.bad = [P.left, r]; P.left = null; g.mistakes++; tone(false); setTimeout(() => { if (g.pairs === P) { P.bad = null; ctx.render(); } }, 600); }
    ctx.render();
  },
  async gNext(ctx) {
    const g = ctx.S.ui.game;
    if (g.hearts <= 0) { g.failed = true; return ctx.render(); }
    g.i++; resetQ(g);
    if (g.i >= g.qs.length) {
      g.finished = true; g.stars = g.mistakes === 0 ? 3 : g.mistakes <= 2 ? 2 : 1; g.xp = 10 + (g.mistakes === 0 ? 5 : 0);
      ctx.render(); confetti(); tone(true);
      try { ctx.S.data.progress = { ...(ctx.S.data.progress || {}), ...(await ctx.api.addXp(g.xp, g.key, g.stars)) }; ctx.load("progress", () => ctx.api.progress()); ctx.load("leaderboard", () => ctx.api.leaderboard()); } catch (e) { toast(ctx.t("err_generic"), "bad"); }
      return;
    }
    ctx.render();
  },
  gAgain(ctx) { const g = ctx.S.ui.game; startGame(ctx, g.key, g.title, g.src, g.lang); },
  gExit(ctx) { ctx.S.ui.game = null; ctx.render(); window.scrollTo(0, 0); },
};
