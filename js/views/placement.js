// Einstufungstest IN der App, mit dem eigenen Konto (Schüler:in, bei kleinen Kindern das Elternkonto).
// Erster Test: sobald jemand angemeldet ist und noch kein Niveau hat. Zweiter Test (nach 3 Monaten):
// nur wenn die Rezeption ihn in der Schule freigibt (vor der Kamera). Das Ergebnis speichert der Server.
import { esc, icon, toast } from "../ui.js";
import { PT, PT_LEVELS, PT_PASS, PT_WRITE } from "../placement-data.js";

export function loadMine(ctx) { return ctx.load("myPlacement", () => (ctx.api.myPlacement ? ctx.api.myPlacement() : Promise.resolve([])).catch(() => [])); }

export function enter(ctx) { loadMine(ctx); }

const SK = { g: ["✍️", "lvl_sk_g"], v: ["🔤", "lvl_sk_v"], r: ["📖", "lvl_sk_r"], l: ["🎧", "lvl_sk_l"] };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Hinweis auf der Startseite, solange ein Test offen ist
export function banner(ctx) {
  const { t, S } = ctx; const list = S.data.myPlacement; if (!list || !list.length) return "";
  return `<section class="card stack pt-banner">
    <h3>${icon("star", 18)} ${esc(t(list.some((x) => x.kind === "exam") ? "mp_exam_title" : "plc_title"))}</h3>
    <p class="muted">${esc(t("plc_hint"))}</p>
    <a class="btn big" href="#placement">${icon("check", 18)} ${esc(t("mp_start"))}</a>
  </section>`;
}

// Zustand eines laufenden Tests (nur im Speicher)
function run(ctx) { return (ctx.S.ui.mp ||= null); }
function start(ctx, x) {
  const lang = PT[x.lang] ? x.lang : "en";
  ctx.S.ui.mp = { who: x, lang, li: 0, qi: 0, items: [], answers: [], sel: null, plays: 0, level: null, step: "test", write: "" };
  load(ctx.S.ui.mp);
}
function load(st) { const lv = PT_LEVELS[st.li]; st.items = PT[st.lang][lv].map((q) => ({ ...q, lv, opts: shuffle(q.o.map((o, i) => ({ o, ok: i === 0 }))) })); st.qi = 0; }
function stats(st) { const s = {}; for (const k of Object.keys(SK)) { const a = st.answers.filter((x) => x.k === k); s[k] = a.length ? Math.round((a.filter((x) => x.ok).length / a.length) * 100) : 0; } return s; }

let player = null;
function play(st, q) {
  try { if (player) player.pause(); } catch (e) { /* egal */ }
  const i = PT[st.lang][q.lv].findIndex((x) => x.s === q.s);
  player = new Audio(`audio/einstufung/${st.lang}-${q.lv}-${i}.mp3`);
  player.onerror = () => { try { const u = new SpeechSynthesisUtterance(q.s); u.lang = { en: "en-GB", fr: "fr-FR", de: "de-DE", es: "es-ES" }[st.lang]; u.rate = 0.92; speechSynthesis.speak(u); } catch (e) { /* kein Ton */ } };
  player.play().catch(() => {});
}

export function html(ctx) {
  const { t, S } = ctx; const list = S.data.myPlacement; const st = run(ctx);
  const head = `<h1 class="page-title">${icon("star", 26)} ${esc(t("mp_page"))}</h1>`;
  if (!list) return `<div class="page">${head}<div class="skeleton row-sk"></div></div>`;
  if (!st) {
    if (!list.length) return `<div class="page">${head}<div class="empty">${icon("check", 40)}<p>${esc(t("mp_none"))}</p></div></div>`;
    return `<div class="page stack">${head}<p class="muted">${esc(t("mp_intro"))}</p>
      ${list.map((x) => `<div class="item row spread wrap"><span><b>${esc(x.name)}</b><br><small class="muted">${esc(x.course || "")} · ${esc(t("ly_lang_" + (x.lang || "other")))}${x.kind === "exam" ? " · " + esc(t("mp_exam_tag")) : ""}</small></span>
        <button class="btn sm" data-act="mpStart" data-id="${esc(x.student_id)}">${icon("check", 15)} ${esc(t("mp_start"))}</button></div>`).join("")}
    </div>`;
  }
  if (st.step === "done") {
    const lv = st.result?.level || st.level || "A0";
    return `<div class="page stack">${head}<section class="card stack" style="text-align:center">
      <div class="muted">${esc(st.who.name)}</div><div class="pt-big">${esc(lv)}</div>
      ${skillBars(ctx, stats(st))}
      <p>${esc(t(st.who.kind === "exam" ? "mp_done_exam" : "mp_done"))}</p>
      <button class="btn" data-act="mpClose">${esc(t("mp_back"))}</button></section></div>`;
  }
  if (st.step === "write") {
    return `<div class="page stack">${head}<section class="card stack">
      <span class="pill">✍️ ${esc(t("pn_s_w"))}</span><h2 dir="ltr">${esc(PT_WRITE[st.lang])}</h2>
      <textarea id="mp-w" dir="ltr" rows="4" maxlength="600"></textarea>
      <button class="btn big green-btn" data-act="mpSend">${icon("send", 18)} ${esc(t("mp_send"))}</button>
      <button class="btn ghost" data-act="mpSend" data-skip="1">${esc(t("mp_skip_write"))}</button></section></div>`;
  }
  const q = st.items[st.qi]; const total = PT_LEVELS.length * 8; const done = st.answers.length;
  return `<div class="page stack">${head}
    <div class="row spread"><small class="muted">${esc(st.who.name)} · ${esc(t("ly_lang_" + st.lang))}</small><small class="muted">${done + 1}</small></div>
    <div class="ly-bar"><i class="green" style="width:${Math.min(100, Math.round((done / total) * 100))}%"></i></div>
    ${done < 3 ? `<p class="mp-dk-hint">💡 ${esc(t("mp_dk_hint"))}</p>` : ""}
    <section class="card stack">
      <span class="pill">${SK[q.k][0]} ${esc(t(SK[q.k][1]))}</span>
      ${q.r ? `<p class="pt-read" dir="ltr">${esc(q.r)}</p>` : ""}
      ${q.k === "l" ? `<button class="btn ghost" data-act="mpPlay" ${st.plays >= 2 ? "disabled" : ""}>▶️ ${esc(t("mp_listen", { n: 2 - st.plays }))}</button>` : ""}
      <h2 dir="ltr">${esc(q.q)}</h2>
      <div class="stack">${q.opts.map((o, i) => `<button class="btn ${st.sel === i ? "" : "ghost"} mp-opt" dir="ltr" data-act="mpPick" data-i="${i}">${esc(o.o)}</button>`).join("")}</div>
      <button class="btn big green-btn" data-act="mpNext" ${st.sel === null ? "disabled" : ""}>${esc(t("mp_next"))}</button>
      <button class="btn ghost" data-act="mpNext" data-dk="1">🤷 ${esc(t("mp_dk"))}</button>
    </section></div>`;
}

function skillBars(ctx, s) {
  return `<div class="stack">${Object.entries(s).map(([k, v]) => `<div class="row spread"><span>${SK[k][0]} ${esc(ctx.t(SK[k][1]))}</span><b>${v}%</b></div><div class="ly-bar"><i class="${v >= 75 ? "green" : v >= 50 ? "gold" : "red"}" style="width:${v}%"></i></div>`).join("")}</div>`;
}

export const actions = {
  mpStart(ctx, el) { const x = (ctx.S.data.myPlacement || []).find((y) => y.student_id === el.dataset.id); if (!x) return; start(ctx, x); ctx.render(); scrollTo(0, 0); },
  mpPick(ctx, el) { ctx.S.ui.mp.sel = Number(el.dataset.i); ctx.render(); },
  mpPlay(ctx) { const st = ctx.S.ui.mp; st.plays++; play(st, st.items[st.qi]); ctx.render(); },
  // „Weiß ich nicht“ zählt als falsch (kein Raten). 4× in einem Niveau → dieses Niveau ist zu schwer, Test geht zum Schreibteil.
  mpNext(ctx, el) {
    const st = ctx.S.ui.mp; const q = st.items[st.qi]; const dk = !!el?.dataset.dk; if (st.sel === null && !dk) return;
    st.answers.push({ k: q.k, lv: q.lv, ok: dk ? false : q.opts[st.sel].ok, dk }); st.sel = null;
    if (st.answers.filter((a) => a.lv === q.lv && a.dk).length >= 4) { try { player && player.pause(); } catch (e) { /* egal */ } st.plays = 0; st.step = "write"; ctx.render(); scrollTo(0, 0); return; } st.plays = 0; try { player && player.pause(); } catch (e) { /* egal */ }
    if (st.qi < st.items.length - 1) { st.qi++; ctx.render(); return; }
    const ok = st.answers.filter((a) => a.lv === q.lv && a.ok).length;
    if (ok >= Math.ceil(st.items.length * PT_PASS)) { st.level = q.lv; if (st.li < PT_LEVELS.length - 1) { st.li++; load(st); ctx.render(); scrollTo(0, 0); return; } }
    st.step = "write"; ctx.render(); scrollTo(0, 0);
  },
  async mpSend(ctx, el) {
    const st = ctx.S.ui.mp; st.write = el.dataset.skip ? "" : (document.getElementById("mp-w")?.value || "").trim();
    const level = st.level || "A0";
    const res = await ctx.act(() => ctx.api.submitMyLevel({ student_id: st.who.student_id, level, skills: stats(st), write: st.write || null }), ctx.t("saved"));
    st.result = res || { level }; st.step = "done";
    ctx.S.data.myPlacement = (ctx.S.data.myPlacement || []).filter((x) => x.student_id !== st.who.student_id); ctx.render(); scrollTo(0, 0);
  },
  mpClose(ctx) { ctx.S.ui.mp = null; ctx.render(); },
};
