// Büro: Wer hält seine Schüler:innen am besten? Pro Sprache verglichen (letzte 90 Tage).
// Neue Anmeldungen gehen an die Lehrkraft mit dem besten Wert in derselben Sprache. Nur mit Finanz-Freigabe.
import { esc, icon } from "../ui.js";

export function loadLoyalty(ctx) { ctx.load("loyalty", () => ctx.api.teacherLoyalty().catch(() => [])); }

const FLAG = { en: "🇬🇧", fr: "🇫🇷", de: "🇩🇪", other: "🌍" };
export function langOf(s) { const x = String(s || "").toLowerCase(); return /engl/.test(x) ? "en" : /fran|fren/.test(x) ? "fr" : /deut|germ|alle/.test(x) ? "de" : /espa|span/.test(x) ? "es" : "other"; }
const keepOf = (r) => { const base = r.active + r.stopped.length; return base ? Math.round((r.active / base) * 100) : 100; };

export function loyaltyTab(ctx) {
  const { t, S } = ctx; const rows = S.data.loyalty;
  if (!rows) return `<div class="skeleton row-sk"></div><div class="skeleton row-sk"></div>`;
  if (!rows.length) return `<div class="empty"><p>${esc(t("ly_none"))}</p></div>`;
  const byLang = {}; rows.forEach((r) => (byLang[r.lang] ||= []).push({ ...r, keep: keepOf(r) }));
  const open = S.ui.lyOpen;
  return `<section class="card stack">
    <h3>${icon("trophy", 18)} ${esc(t("ly_title"))}</h3>
    <small class="muted">${esc(t("ly_hint"))}</small>
    ${Object.entries(byLang).map(([lang, list]) => {
      list.sort((a, b) => b.keep - a.keep || b.active - a.active);
      const best = list[0]; const worst = list.length > 1 ? list[list.length - 1] : null; const gap = worst ? best.keep - worst.keep : 0;
      return `<div class="stack ly-lang">
        <h4>${FLAG[lang] || ""} ${esc(t("ly_lang_" + lang))}</h4>
        ${list.map((r) => {
          const tag = list.length < 2 ? ["n", t("ly_alone")] : r === best ? ["g", t("ly_gets_new")] : r === worst && gap >= 5 ? ["r", t("ly_no_new")] : ["n", t("ly_normal")];
          const col = r.keep >= 90 ? "green" : r.keep >= 80 ? "gold" : "red";
          return `<div class="ly-row ${tag[0] === "g" ? "best" : tag[0] === "r" ? "worst" : ""}">
            <div class="row spread"><b>${esc(r.teacher)}</b><span class="tag ${tag[0]}">${tag[0] === "g" ? "✓ " : tag[0] === "r" ? "✗ " : ""}${esc(tag[1])}</span></div>
            <div class="ly-bar"><i class="${col}" style="width:${r.keep}%"></i></div>
            <div class="row wrap ly-nums"><span>${esc(t("ly_kept", { a: r.active, b: r.active + r.stopped.length, p: r.keep }))}</span>${r.stopped.length ? `<button class="link-btn bad" data-act="lyOpen" data-k="${esc(r.teacher)}">↓${r.stopped.length} ${esc(t("ly_stopped"))}</button>` : ""}<span>⭐ ${r.long3}</span><span>🎓 ${r.passed || 0}</span><span class="${(r.notes_week || 0) >= r.active ? "" : "bad"}" title="${esc(t("ly_notes_hint"))}">✍️ ${esc(t("ly_notes", { a: r.notes_week || 0, b: r.active }))}</span></div>
            ${open === r.teacher ? `<div class="ly-lost">${r.stopped.map((x) => `<div class="row spread wrap"><span><b>${esc(x.name)}</b> <small class="muted">${esc(x.course)} · ${esc(String(x.day || "").split("-").reverse().join("."))}</small></span><span class="pill ${x.reason === "unhappy" ? "red" : "outline"}">${esc(t("stop_r_" + (x.reason || "other")))}${x.note ? " · " + esc(x.note) : ""}</span></div>`).join("")}</div>` : ""}
          </div>`;
        }).join("")}
        ${list.length > 1 ? `<div class="ly-next">${esc(t("ly_next", { l: t("ly_lang_" + lang) }))} ← <b>${esc(best.teacher)}</b></div>` : ""}
      </div>`;
    }).join("")}
  </section>`;
}

export const loyaltyActions = {
  lyOpen(ctx, el) { ctx.S.ui.lyOpen = ctx.S.ui.lyOpen === el.dataset.k ? null : el.dataset.k; ctx.render(); },
};
