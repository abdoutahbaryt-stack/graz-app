// Prüfungstraining A1–B2 + Einstufungstest (Teil von "Lernen").
import { esc, icon, shuffle, confetti, toast } from "../ui.js";
import { EXAMS, EXAM_LEVELS } from "../exam-data.js";

const LANGS = [["de", "Deutsch", "🇩🇪"], ["en", "English", "🇬🇧"], ["fr", "Français", "🇫🇷"]];

export function examCard(ctx) {
  const { t, S } = ctx; const lg = S.ui.exLang || "de"; const hist = S.data.examHist || [];
  return `
  <section class="card stack exam-card">
    <div class="row spread wrap"><h3>${icon("star", 20)} ${esc(t("ex_title"))}</h3><small class="muted">${esc(t("ex_own"))}</small></div>
    <p class="muted small">${esc(t("ex_hint"))}</p>
    <div class="chips">${LANGS.map(([k, n, f]) => `<button class="chip ${lg === k ? "on" : ""}" data-act="exLang" data-k="${k}">${f} ${esc(n)}</button>`).join("")}</div>
    <div class="ex-levels">
      ${EXAM_LEVELS.map((l) => { const best = Math.max(0, ...hist.filter((h) => h.lang === lg && h.level === l).map((h) => Math.round(h.score / h.total * 100))); return `<button class="ex-level" data-act="exStart" data-k="${l}"><b>${l}</b><small>${esc(t("ex_lvl_" + l))}</small>${best ? `<i class="pill ${best >= 60 ? "green" : "gold"}">${best}%</i>` : ""}</button>`; }).join("")}
      <button class="ex-level place" data-act="exStart" data-k="placement"><b>${icon("chart", 18)}</b><small>${esc(t("ex_placement"))}</small></button>
    </div>
  </section>`;
}

export function examHtml(ctx) {
  const { t, S } = ctx; const x = S.ui.exam;
  const total = x.qs.length;
  if (x.i >= total) return result(ctx, x);
  const q = x.qs[x.i]; const sel = x.sel;
  return `
  <div class="exam">
    <div class="g-top"><button class="icon-btn" data-act="exQuit" aria-label="${esc(t("quit"))}">${icon("close", 26)}</button>
      <div class="g-progress"><i style="width:${Math.round(x.i / total * 100)}%"></i></div><span class="muted small" dir="ltr">${x.i + 1}/${total}</span></div>
    <p class="muted small">${esc(x.level === "placement" ? t("ex_placement") : x.level)} · ${esc(LANGS.find(([k]) => k === x.lang)?.[1] || "")}${x.level === "placement" ? ` · ${q.lvl}` : ""}</p>
    ${q.r ? `<div class="ex-read" dir="ltr">${esc(q.r)}</div>` : ""}
    <h2 class="ex-q" dir="ltr">${esc(q.q)}</h2>
    <div class="g-opts">${q.o.map((o, i) => `<button class="g-opt ${sel === i ? "sel" : ""}" data-act="exPick" data-i="${i}" dir="ltr">${esc(o)}</button>`).join("")}</div>
    <div class="g-foot"><button class="btn big green-btn" data-act="exNext" ${sel == null ? "disabled" : ""}>${esc(x.i + 1 === total ? t("ex_finish") : t("continue"))}</button></div>
  </div>`;
}

function placementLevel(x) {
  let rec = null;
  for (const l of EXAM_LEVELS) {
    const qs = x.qs.map((q, i) => ({ q, ok: x.ans[i] === q.a })).filter((y) => y.q.lvl === l);
    if (qs.filter((y) => y.ok).length >= Math.ceil(qs.length * 0.75)) rec = l; else break;
  }
  return rec;
}

function result(ctx, x) {
  const { t } = ctx;
  const ok = x.qs.filter((q, i) => x.ans[i] === q.a).length; const pct = Math.round(ok / x.qs.length * 100);
  const wrong = x.qs.map((q, i) => ({ q, i })).filter(({ q, i }) => x.ans[i] !== q.a);
  const rec = x.level === "placement" ? placementLevel(x) : null;
  return `
  <div class="exam ex-result">
    <div class="ex-score ${pct >= 60 ? "pass" : "fail"}"><b>${pct}%</b><small dir="ltr">${ok}/${x.qs.length}</small></div>
    ${x.level === "placement"
      ? `<h2>${esc(rec ? t("ex_rec", { l: rec }) : t("ex_rec_start"))}</h2><p class="muted">${esc(t("ex_rec_hint"))}</p>`
      : `<h2>${esc(pct >= 60 ? t("ex_pass", { l: x.level }) : t("ex_fail", { l: x.level }))}</h2><p class="muted">${esc(t("ex_pass_hint"))}</p>`}
    ${wrong.length ? `<div class="card stack"><b>${esc(t("ex_review"))}</b>${wrong.map(({ q, i }) => `<div class="ex-rev"><span dir="ltr">${esc(q.q)}</span><small><span class="bad" dir="ltr">✗ ${esc(q.o[x.ans[i]] ?? "–")}</span> · <span class="good" dir="ltr">✓ ${esc(q.o[q.a])}</span></small></div>`).join("")}</div>` : ""}
    <div class="row wrap"><button class="btn big" data-act="exStart" data-k="${x.level}">${esc(t("try_again"))}</button><button class="btn big ghost" data-act="exQuit">${esc(t("continue"))}</button></div>
  </div>`;
}

export const examActions = {
  exLang(ctx, el) { ctx.S.ui.exLang = el.dataset.k; ctx.render(); },
  exStart(ctx, el) {
    const lang = ctx.S.ui.exLang || "de"; const level = el.dataset.k; const bank = EXAMS[lang];
    const qs = level === "placement"
      ? EXAM_LEVELS.flatMap((l) => shuffle(bank[l]).slice(0, 4).map((q) => ({ ...q, lvl: l })))
      : shuffle(bank[level]).map((q) => ({ ...q, lvl: level }));
    ctx.S.ui.exam = { lang, level, qs, i: 0, ans: [], sel: null, saved: false };
    window.scrollTo(0, 0); ctx.render();
  },
  exPick(ctx, el) { ctx.S.ui.exam.sel = Number(el.dataset.i); ctx.render(); },
  exNext(ctx) {
    const x = ctx.S.ui.exam; if (x.sel == null) return;
    x.ans[x.i] = x.sel; x.sel = null; x.i++;
    if (x.i >= x.qs.length && !x.saved) {
      x.saved = true; const score = x.qs.filter((q, i) => x.ans[i] === q.a).length;
      if (score / x.qs.length >= 0.6) confetti();
      const row = { lang: x.lang, level: x.level, score, total: x.qs.length };
      if (x.level === "placement") row.rec_level = placementLevel(x) || "A1";
      ctx.api.saveExam?.(row).then(() => { (ctx.S.data.examHist ||= []).unshift({ ...row, created_at: new Date().toISOString() }); }).catch(() => {});
    }
    window.scrollTo(0, 0); ctx.render();
  },
  exQuit(ctx) { ctx.S.ui.exam = null; ctx.render(); },
};
