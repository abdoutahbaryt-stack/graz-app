// Einstufungstest Deutsch (A1–B2), 40 Fragen + kurzer Text.
// Schüler: Start → eine Frage pro Bildschirm → Text → Ergebnis. Lehrkräfte: Liste aller Ergebnisse.
// Die Lösungen sind NICHT in der App: der Server rechnet die Punkte und schickt die Fehler erst nach der Abgabe.
import { esc, icon } from "../ui.js";
import { DT, DT_LEVELS, DT_WRITE } from "../dtest-data.js";

const N = DT.length;
// „Weiß ich nicht“ in allen Sprachen der Schule – wer kein Deutsch kann, versteht den Knopf trotzdem
const DK_ALL = "ما عرفتش · Je ne sais pas · I don't know · Weiß ich nicht · No lo sé";
const LS = (ctx) => "glc-dtest-" + (ctx.S.me?.id || "");
const readLocal = (ctx) => { try { return JSON.parse(localStorage.getItem(LS(ctx))) || null; } catch (e) { return null; } };
const writeLocal = (ctx, st) => { try { localStorage.setItem(LS(ctx), JSON.stringify({ answers: st.answers, text: st.text, i: st.i })); } catch (e) { /* egal */ } };
const count = (a) => Object.keys(a || {}).length;

export function enter(ctx) {
  if (ctx.isStaff()) { ctx.load("dtList", () => ctx.api.dtList()); return; }
  ctx.S.ui.dt = null;
  ctx.load("dtMine", () => ctx.api.dtMine());
}
export function loadMine(ctx) { if (!ctx.isStaff() && ctx.S.data.dtMine === undefined) ctx.load("dtMine", () => ctx.api.dtMine().catch(() => null)); }

// Karte auf der Startseite der Schüler
export function banner(ctx) {
  const { t, S } = ctx; const m = S.data.dtMine; if (!m) return "";
  const german = S.courses.some((c) => S.myCourses.includes(c.id) && /deutsch|german|allemand|ألمان/i.test(`${c.language || ""} ${c.name || ""}`));
  if (!german && !m.done && !count(m.answers)) return "";
  if (m.done) return `<a class="item row spread" href="#dtest"><span>${icon("star", 18)} <b>${esc(t("dt_title"))}</b></span><span class="lvl-badge">${esc(lvName(ctx, m.result?.level_teacher || m.result?.level))}</span></a>`;
  const n = Math.max(count(m.answers), count(readLocal(ctx)?.answers));
  return `<section class="card stack pt-banner"><h3>${icon("star", 18)} ${esc(t("dt_title"))}</h3>
    <p class="muted">${esc(t(n ? "dt_banner_go" : "dt_banner", { n, m: N }))}</p>
    <a class="btn big" href="#dtest">${esc(t(n ? "dt_continue" : "dt_start"))}</a></section>`;
}

const lvName = (ctx, l) => (!l || l === "A0" ? ctx.t("dt_under") : l);

// Zustand des laufenden Tests: Server-Stand + lokaler Stand (das Neuere gewinnt = mehr Antworten)
function state(ctx) {
  const S = ctx.S; if (S.ui.dt) return S.ui.dt;
  const srv = S.data.dtMine || {}; const loc = readLocal(ctx);
  const base = loc && count(loc.answers) >= count(srv.answers) ? loc : srv;
  return (S.ui.dt = { step: "start", i: Math.min(N - 1, base.i ?? count(base.answers)), answers: { ...(base.answers || {}) }, text: base.text || "", confirm: false });
}

let timer = 0;
function autosave(ctx, st) {
  writeLocal(ctx, st);
  clearTimeout(timer); timer = setTimeout(() => { ctx.api.dtSave({ answers: st.answers, text: st.text }).catch(() => {}); }, 700);
}

export function html(ctx) {
  const { t, S } = ctx;
  const head = `<h1 class="page-title">${icon("star", 26)} ${esc(t("dt_title"))}</h1>`;
  if (ctx.isStaff()) return staffHtml(ctx, head);
  const m = S.data.dtMine;
  if (m === undefined || m === null) return `<div class="page">${head}<div class="skeleton row-sk"></div></div>`;
  if (m.done) return resultHtml(ctx, head, m.result);
  const st = state(ctx); const done = count(st.answers);

  if (st.step === "start") return `<div class="page stack">${head}
    <section class="card stack">
      <p>${esc(t("dt_intro"))}</p>
      <ul class="dt-rules">
        <li>⏱️ ${esc(t("dt_rule_time"))}</li>
        <li>🚫 ${esc(t("dt_rule_tr"))}</li>
        <li>❓ ${esc(t("dt_rule_guess"))}</li>
        <li>💾 ${esc(t("dt_rule_save"))}</li>
      </ul>
      ${done ? `<p class="muted">${esc(t("dt_banner_go", { n: done, m: N }))}</p>` : ""}
      <button class="btn big green-btn" data-act="dtGo">${esc(t(done ? "dt_continue" : "dt_start"))}</button>
    </section></div>`;

  if (st.step === "write") return `<div class="page stack">${head}
    <div class="row spread"><small class="muted">${esc(t("dt_write_title"))}</small><small class="muted">${done}/${N}</small></div>
    <div class="ly-bar"><i class="green" style="width:100%"></i></div>
    <section class="card stack">
      <span class="pill">✍️ ${esc(t("dt_write_title"))}</span>
      <h2 class="dt-q" dir="ltr" lang="de">${esc(DT_WRITE)}</h2>
      <textarea id="dt-text" data-p data-input="dtText" dir="ltr" lang="de" rows="7" maxlength="1500">${esc(st.text)}</textarea>
      ${done < N ? `<p class="dt-warn">${esc(t("dt_open_q", { n: N - done }))}</p>` : ""}
      ${st.confirm ? `<p class="dt-warn">${esc(t("dt_confirm"))}</p>` : ""}
      <div class="dt-nav one">
        <button class="btn green-btn" data-act="dtSubmit">${icon("send", 16)} ${esc(t(st.confirm ? "dt_submit_yes" : "dt_submit"))}</button>
        <button class="btn ghost" data-act="dtBack">‹ ${esc(t("dt_back"))}</button>
      </div>
    </section></div>`;

  const q = DT[st.i]; const a = st.answers[q.id];
  return `<div class="page stack">${head}
    <div class="row spread"><small class="muted">${esc(t("dt_q_of", { n: st.i + 1, m: N }))}</small><small class="muted">${esc(q.lv)}</small></div>
    <div class="ly-bar"><i class="green" style="width:${Math.round((st.i / N) * 100)}%"></i></div>
    <section class="card stack">
      ${q.r ? `<span class="pill">📖 ${esc(t("dt_read"))}</span><p class="pt-read dt-read" dir="ltr" lang="de">${esc(q.r)}</p>` : ""}
      <h2 class="dt-q" dir="ltr" lang="de">${esc(q.q)}</h2>
      <div class="stack">${q.o.map((o, i) => `<button class="dt-opt ${a === i ? "on" : ""}" dir="ltr" lang="de" data-act="dtPick" data-i="${i}" aria-pressed="${a === i}"><i>${a === i ? "✓" : "ABCD"[i]}</i><span>${esc(o)}</span></button>`).join("")}
        <button class="dt-opt dt-dk ${a === -1 ? "on" : ""}" data-act="dtPick" data-i="-1" aria-pressed="${a === -1}"><i>?</i><span><b>${esc(t("mp_dk"))}</b><small>${esc(DK_ALL)}</small></span></button></div>
      <div class="dt-nav">
        <button class="btn ghost" data-act="dtBack" ${st.i === 0 ? "disabled" : ""}>‹ ${esc(t("dt_back"))}</button>
        <button class="btn green-btn" data-act="dtNext" ${a === undefined ? "disabled" : ""}>${esc(t("mp_next"))} ›</button>
      </div>
    </section>
    <small class="muted" style="text-align:center">💾 ${esc(t("dt_rule_save"))}</small></div>`;
}

function scoreBars(ctx, r) {
  return `<div class="stack">${DT_LEVELS.map((l) => { const p = r.scores?.[l] ?? 0; const ok = p >= 7; return `<div class="row spread"><span><b>${l}</b> <small class="muted">${esc(ctx.t(ok ? "dt_pass" : "dt_fail"))}</small></span><b>${p}/10</b></div><div class="ly-bar"><i class="${ok ? "green" : p >= 5 ? "gold" : "red"}" style="width:${p * 10}%"></i></div>`; }).join("")}</div>`;
}
function errorList(ctx, r) {
  const { t } = ctx; const errs = r.errors || [];
  if (!errs.length) return `<p class="muted">${esc(t("dt_no_errors"))}</p>`;
  return errs.map((e) => { const q = DT.find((x) => x.id === e.id); if (!q) return ""; return `<div class="dt-err" dir="ltr" lang="de">
    <small class="muted">${q.id} · ${q.lv}</small>
    ${q.r ? `<p class="dt-read-s">${esc(q.r)}</p>` : ""}
    <b>${esc(q.q)}</b>
    <span class="bad">✗ ${esc(e.picked === -1 || e.picked == null ? "❓ " + t("mp_dk") : q.o[e.picked])}</span>
    <span class="good">✓ ${esc(q.o[e.correct])}</span>
    <small>${esc(e.why || "")}</small></div>`; }).join("");
}

function resultHtml(ctx, head, r) {
  const { t } = ctx; const lv = r.level_teacher || r.level;
  return `<div class="page stack">${head}
    <section class="card stack" style="text-align:center">
      <div class="muted">${esc(t("dt_result"))}</div><div class="pt-big">${esc(lvName(ctx, lv))}</div>
      ${r.level_teacher ? `<small class="muted">${esc(t("dt_by_teacher"))}</small>` : `<small class="muted">${esc(t("dt_teacher_reads"))}</small>`}
    </section>
    <section class="card stack"><h3>${esc(t("dt_points"))}</h3>${scoreBars(ctx, r)}</section>
    <section class="card stack"><h3>${esc(t("dt_errors"))} (${(r.errors || []).length})</h3>${errorList(ctx, r)}</section>
  </div>`;
}

function staffHtml(ctx, head) {
  const { t, S } = ctx; const list = S.data.dtList;
  if (!list) return `<div class="page">${head}<div class="skeleton row-sk"></div></div>`;
  if (!list.length) return `<div class="page">${head}<div class="empty">${icon("star", 40)}<p>${esc(t("dt_none"))}</p></div></div>`;
  const L = ["A0", ...DT_LEVELS];
  return `<div class="page stack">${head}<p class="muted">${esc(t("dt_list_hint"))}</p>
    ${list.map((r) => { const lv = r.level_teacher || r.level; return `<details class="card dt-res">
      <summary><span class="grow"><b>${esc(r.name)}</b><br><small class="muted">${esc(r.day)} · ${DT_LEVELS.map((l) => `${l} ${r.scores?.[l] ?? 0}`).join(" · ")}</small>
        ${r.check ? `<br><span class="pill red">⚠️ ${esc(t("dt_check"))}</span>` : ""}</span>
        <span class="lvl-badge">${esc(lvName(ctx, lv))}</span></summary>
      <div class="stack">
        ${scoreBars(ctx, r)}
        <h3>✍️ ${esc(t("dt_text"))}</h3>
        <p class="pt-read dt-read" dir="ltr" lang="de">${r.text ? esc(r.text) : `<i class="muted">${esc(t("dt_no_text"))}</i>`}</p>
        <label class="stack"><b>${esc(t("dt_set"))}</b>
          <span class="row"><select id="dt-lv-${esc(r.id)}">${L.map((l) => `<option value="${l}" ${l === lv ? "selected" : ""}>${esc(lvName(ctx, l))}</option>`).join("")}</select>
          <button class="btn sm" data-act="dtSetLevel" data-id="${esc(r.id)}">${icon("check", 15)} ${esc(t("save"))}</button></span>
          <small class="muted">${esc(t("dt_auto", { l: lvName(ctx, r.level) }))}${r.level_teacher ? " · " + esc(t("dt_by_teacher")) : ""}</small></label>
        <h3>${esc(t("dt_errors"))} (${(r.errors || []).length})</h3>
        ${errorList(ctx, r)}
      </div></details>`; }).join("")}
  </div>`;
}

export const actions = {
  dtGo(ctx) { const st = state(ctx); st.step = count(st.answers) >= N ? "write" : "q"; ctx.render(); scrollTo(0, 0); },
  dtPick(ctx, el) { const st = state(ctx); st.answers[DT[st.i].id] = Number(el.dataset.i); autosave(ctx, st); ctx.render(); },
  dtNext(ctx) {
    const st = state(ctx); if (st.answers[DT[st.i].id] === undefined) return;
    if (st.i < N - 1) st.i++; else st.step = "write";
    writeLocal(ctx, st); ctx.render(); scrollTo(0, 0);
  },
  dtBack(ctx) {
    const st = state(ctx); st.confirm = false;
    if (st.step === "write") { st.step = "q"; st.i = N - 1; } else if (st.i > 0) st.i--;
    writeLocal(ctx, st); ctx.render(); scrollTo(0, 0);
  },
  dtText(ctx, el) { const st = state(ctx); st.text = el.value; autosave(ctx, st); },
  async dtSubmit(ctx) {
    const st = state(ctx); st.text = (document.getElementById("dt-text")?.value ?? st.text).trim();
    if (!st.confirm) { st.confirm = true; ctx.render(); return; }
    clearTimeout(timer);
    const res = await ctx.act(() => ctx.api.dtSubmit({ answers: st.answers, text: st.text }), ctx.t("saved"));
    ctx.S.data.dtMine = { done: true, result: res }; ctx.S.ui.dt = null;
    try { localStorage.removeItem(LS(ctx)); } catch (e) { /* egal */ }
    ctx.render(); scrollTo(0, 0);
  },
  async dtSetLevel(ctx, el) {
    const id = el.dataset.id; const level = document.getElementById("dt-lv-" + id)?.value; if (!level) return;
    await ctx.act(() => ctx.api.dtSetLevel(id, level), ctx.t("saved"));
    const r = (ctx.S.data.dtList || []).find((x) => x.id === id); if (r) r.level_teacher = level; ctx.render();
  },
};
