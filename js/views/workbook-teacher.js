// Lehrer-Bereich → Reiter "Buch": wo steht wer im Buch, häufige Fehler (Regeln), Texte korrigieren.
import { esc, toast } from "../ui.js";
import { RULES, bookForCourse, loadLesson } from "../wb/books.js";

const LES = {};
export function loadBook(ctx, c) {
  ctx.load("wbc_" + c.id, () => ctx.api.courseBook ? ctx.api.courseBook(c.id) : Promise.resolve([]));
  ctx.load("wbw_" + c.id, () => ctx.api.courseBookWrites ? ctx.api.courseBookWrites(c.id) : Promise.resolve([]));
  const b = bookForCourse(c);
  if (b) b.lessons.filter((l) => l.load && !LES[`${b.id}-${l.n}`]).forEach((l) => loadLesson(b, l.n).then((L) => { if (L) { LES[L.key] = L; ctx.render(); } }));
}

export function bookTab(ctx, c) {
  const { t, S } = ctx; const b = bookForCourse(c);
  if (!b) return `<p class="muted">${esc(t("wb_t_nobook"))}</p>`;
  const rows = S.data["wbc_" + c.id], writes = S.data["wbw_" + c.id];
  if (!rows || !writes) return `<div class="skeleton row-sk"></div>`;
  const lessons = b.lessons.filter((l) => l.load).map((l) => LES[`${b.id}-${l.n}`]).filter(Boolean);
  const pos = (d) => {
    for (const L of lessons) { const done = d?.lessons?.[L.key]?.done || {}; const nx = L.ex.find((e) => !done[e.id]); if (nx) return { L, nx, n: Object.keys(done).length }; }
    return null;
  };
  const weak = {}; rows.forEach((r) => Object.entries(r.data?.nb || {}).forEach(([k, v]) => { weak[k] = (weak[k] || 0) + (v.n || 0); }));
  const weakList = Object.entries(weak).filter(([k]) => RULES[k]).sort((a, b2) => b2[1] - a[1]).slice(0, 6);
  const open = writes.filter((w) => w.feedback == null);
  return `<section class="card stack">
      <h3 style="margin:0">${esc(t("wb_t_pos"))}</h3><small class="muted" dir="ltr">Deutsch in Dakhla ${esc(b.level)} · ${esc(b.kind)}</small>
      ${rows.length ? rows.map((r) => { const p = pos(r.data); const L0 = lessons[0]; const pct = p ? Math.round(p.n / p.L.ex.length * 100) : 100;
        return `<div class="row spread" style="gap:8px"><span class="grow"><b>${esc(r.name)}</b><br><small class="muted">${!r.data ? esc(t("wb_t_not_started")) : p ? `<span dir="ltr">Lektion ${p.L.n} · Übung ${esc(p.nx.id)}</span>` : "🎉"}</small>
          <div class="wb-prog"><i style="width:${r.data ? pct : 0}%"></i></div></span><small class="muted" dir="ltr">${p ? `${p.n}/${p.L.ex.length}` : L0 ? `${L0.ex.length}/${L0.ex.length}` : ""}</small></div>`; }).join("") : `<p class="muted">${esc(t("wb_t_none"))}</p>`}
    </section>
    <section class="card stack"><h3 style="margin:0">${esc(t("wb_t_weak"))}</h3>
      ${weakList.length ? weakList.map(([k, n]) => `<div class="row spread"><span>${esc(RULES[k].t)} <small class="muted" dir="ltr">${esc(RULES[k].de)}</small></span><span class="pill red">${n}×</span></div>`).join("") : `<p class="muted">${esc(t("wb_t_none"))}</p>`}
    </section>
    <section class="card stack"><h3 style="margin:0">${esc(t("wb_t_writes"))} ${open.length ? `<span class="pill gold">${open.length}</span>` : ""}</h3>
      ${writes.length ? writes.map((w) => { const L = Object.values(LES).find((x) => x.key === w.lesson); const e = L?.ex.find((x) => x.id === w.ex_id);
        return `<div class="item stack" style="gap:6px"><small class="muted"><b>${esc(w.name || "")}</b> · <span dir="ltr">${esc(w.lesson.replace(/^a1\d-/, "Lektion "))} · ${esc(w.ex_id)}${e ? " · " + esc(e.de) : ""}</span></small>
          <div class="wb-text" dir="ltr">${esc(w.text)}</div>
          ${w.feedback != null ? `<small><span class="pill ${w.ok ? "green" : "red"}">${w.ok ? "✅ " + esc(t("wb_t_good")) : "↩️ " + esc(t("wb_t_again"))}</span> <span dir="auto">${esc(w.feedback)}</span></small>`
            : `<textarea id="wbfb-${esc(w.id)}" data-p rows="2" placeholder="${esc(t("wb_t_fb_ph"))}" dir="auto"></textarea>
            <div class="row" style="gap:8px"><button class="btn sm" data-act="wbAnswer" data-id="${esc(w.id)}" data-ok="1" data-c="${esc(c.id)}">✅ ${esc(t("wb_t_good"))}</button><button class="btn sm sec" data-act="wbAnswer" data-id="${esc(w.id)}" data-ok="0" data-c="${esc(c.id)}">↩️ ${esc(t("wb_t_again"))}</button></div>`}
        </div>`; }).join("") : `<p class="muted">${esc(t("wb_t_none"))}</p>`}
    </section>`;
}

export const bookTeacherActions = {
  async wbAnswer(ctx, el) {
    const id = el.dataset.id, ok = el.dataset.ok === "1"; const txt = (document.getElementById("wbfb-" + id)?.value || "").trim();
    const fbText = txt || (ok ? "Sehr gut! 👍" : "Bitte noch einmal schreiben.");
    const row = await ctx.act(() => ctx.api.answerBookWrite(id, fbText, ok), ctx.t("saved"));
    const list = ctx.S.data["wbw_" + el.dataset.c] || []; const w = list.find((x) => x.id === id); if (w) Object.assign(w, { feedback: row?.feedback ?? fbText, ok });
    ctx.render();
  },
};
