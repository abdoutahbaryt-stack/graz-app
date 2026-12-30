// Einstufung beim Eintragen: Niemand fängt ohne Niveau an.
// Gemeinsames Feld für Rezeption (desk.js), Anfrage übernehmen (office.js) und Büro (pay.js).
// Niveau kommt aus dem Einstufungstest (QR / Tablet) oder – bei kleinen Kindern – mündlich von der Lehrkraft.
import { esc, icon } from "../ui.js";
import { DEMO } from "../config.js";

export const LEVELS = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"];

// Lehrkraft-Schlüssel für den Test-Link (einstufung.html?t=…), aus dem Namen der Lehrkraft
const TEACHER_KEYS = ["mohamed", "fatima", "ahlam", "asmaa", "chaimaa"];
export function testLink(teacherName) {
  const k = TEACHER_KEYS.find((x) => String(teacherName || "").toLowerCase().includes(x));
  const q = [k ? "t=" + k : "", DEMO ? "demo=1" : ""].filter(Boolean).join("&");
  return "einstufung.html" + (q ? "?" + q : "");
}

// Kurze Zusammenfassung eines Testergebnisses (aus einer Anfrage mit placement)
export function skillLine(ctx, p) {
  if (!p?.skills) return "";
  const names = { g: "lvl_sk_g", v: "lvl_sk_v", r: "lvl_sk_r", l: "lvl_sk_l" };
  return Object.entries(p.skills).map(([k, v]) => `${ctx.t(names[k] || k)} ${v}%`).join(" · ");
}

// Das Formularstück. prefix = Präfix der Feld-ids (z. B. "da"), preset = { level, source }
export function levelFields(ctx, prefix, preset = {}, teacherName = "") {
  const { t } = ctx; const lv = preset.level || ""; const src = preset.source || "test";
  return `
    <fieldset class="lvl-box">
      <legend>${icon("star", 15)} ${esc(t("lvl_title"))}</legend>
      <small class="muted">${esc(t("lvl_optional_hint"))}</small>
      <div class="grid2">
        <label for="${prefix}-level">${esc(t("lvl_level"))}<select id="${prefix}-level" data-p>
          <option value="">–</option>${LEVELS.map((x) => `<option value="${x}" ${x === lv ? "selected" : ""}>${x === "A0" ? "A0 · " + esc(t("lvl_beginner")) : x}</option>`).join("")}
        </select></label>
        <label for="${prefix}-lsrc">${esc(t("lvl_how"))}<select id="${prefix}-lsrc" data-p>
          <option value="test" ${src === "test" ? "selected" : ""}>${esc(t("lvl_test"))}</option>
          <option value="oral" ${src === "oral" ? "selected" : ""}>${esc(t("lvl_oral"))}</option>
        </select></label>
      </div>
      ${preset.summary ? `<small class="muted">${esc(preset.summary)}</small>` : ""}
      <a class="btn ghost sm" href="${esc(testLink(teacherName))}" target="_blank" rel="noopener">${icon("check", 15)} ${esc(t("lvl_open_test"))}</a>
    </fieldset>`;
}

// Liest Niveau + Art aus dem Formular. Ohne Niveau: Hinweis, null zurück.
export function readLevel(ctx, f, prefix) {
  const level = f.querySelector(`#${prefix}-level`)?.value || "";
  const source = f.querySelector(`#${prefix}-lsrc`)?.value || "test";
  ctx.S.ui.lvlMissing = null;
  // Ohne Niveau: kein Problem – die Person macht den Test danach mit ihrem eigenen App-Konto
  return LEVELS.includes(level) ? { level, level_source: source } : {};
}

export const missingNote = (ctx, prefix) => ctx.S.ui.lvlMissing === prefix ? `<p class="desk-warn">${icon("bell", 15)} ${esc(ctx.t("lvl_missing"))}</p>` : "";

// Kleines Abzeichen mit dem Niveau (z. B. in der Anwesenheitsliste der Lehrkraft)
export const levelBadge = (s) => s?.level ? `<span class="lvl-badge" title="${s.level_source === "oral" ? "oral" : "test"}">${esc(s.level)}</span>` : "";
