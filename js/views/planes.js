// Büro (#planes): alle Klassen als Flugzeuge – Lehrkraft wählen → Klassen → wer sitzt drin.
// Schüler:in antippen: Fehltage (30 Tage), Niveau, Kontakt, bezahlt bis. Reservierungen aus der Anmeldung: bezahlt / frei machen / WhatsApp.
// Nur Rezeption / Besitzer. Die öffentliche Seite (#anmeldung) zeigt keine Namen.
import { esc, icon, toast } from "../ui.js";
import { daysLabel } from "./school.js";

const lbl = (n) => Math.ceil(n / 4) + "ABCD"[(n - 1) % 4];
const dmy = (d) => (d ? d.split("-").reverse().join("/") : "–");
const today = () => new Date().toISOString().slice(0, 10);
const daysLeft = (d) => (d ? Math.ceil((new Date(d + "T12:00:00") - new Date()) / 864e5) : null);
const wa = (p) => { let d = String(p || "").replace(/\D/g, ""); if (d.startsWith("0")) d = "212" + d.slice(1); return d; };
const first = (n) => String(n || "").split(/\s+/)[0];

export function enter(ctx) { ctx.load("regStaff", () => ctx.api.regStaff()); if (ctx.S.me.can_finance) ctx.load("regBank", () => ctx.api.regBank().catch(() => null)); }

// Sitzplan wie auf dem Server: Reservierungen auf ihren Nummern, Schüler:innen auf den kleinsten freien Nummern
function seatsOf(c) {
  const by = new Map(c.people.map((p) => [p.n, { kind: "res", ...p }]));
  const m = Math.max(c.seats, c.students.length + c.people.length); let i = 0;
  for (let n = 1; n <= m && i < c.students.length; n++) if (!by.has(n)) by.set(n, { kind: "stu", ...c.students[i++] });
  return { by, m };
}
function cellClass(p) {
  if (!p) return "pl-free";
  if (p.kind === "stu") return p.absent30 >= 3 ? "pl-abs" : p.next_payday && p.next_payday < today() ? "pl-due" : "pl-stu";
  return p.paid ? "pl-paid" : p.expired ? "pl-late" : "pl-held";
}

function panel(ctx, c, n, p) {
  const { t, S } = ctx;
  if (!p) return `<form class="pl-panel" data-form="plAdd"><b>${lbl(n)} · ${esc(t("pl_add"))}</b>
      <div class="row wrap"><input id="pl-name" data-p class="grow" placeholder="${esc(t("an_name"))}" maxlength="80" required><input id="pl-phone" data-p type="tel" dir="ltr" placeholder="06 …" maxlength="30"></div>
      <button class="btn sm" type="submit">${icon("plus", 15)} ${esc(t("pl_add"))}</button></form>`;
  const phone = p.phone || null;
  const waBtn = phone ? `<a class="btn sm" href="https://wa.me/${wa(phone)}" target="_blank" rel="noopener">💬 WhatsApp</a>` : "";
  if (p.kind === "stu") {
    const late = p.next_payday && p.next_payday < today();
    return `<div class="pl-panel">
      <b dir="auto">${lbl(n)} · ${esc(p.name)}</b>
      <div class="pl-facts">
        <span class="${p.absent30 >= 3 ? "bad" : ""}"><small>${esc(t("pl_absent30"))}</small><b>${p.absent30}</b></span>
        <span><small>${esc(t("pl_present30"))}</small><b>${p.present30}</b></span>
        <span><small>${esc(t("level"))}</small><b>${esc(p.level || "–")}</b></span>
        <span class="${late ? "bad" : ""}"><small>${esc(t("pl_paid_until"))}</small><b dir="ltr">${dmy(p.next_payday)}</b></span>
      </div>
      <small class="muted">${phone ? `📞 <span dir="ltr">${esc(phone)}</span>` : ""}${p.parent ? ` · 👪 ${esc(p.parent)}` : ""}${p.last_day ? ` · ${esc(t("pl_last_seen", { d: dmy(p.last_day) }))}` : ""}</small>
      <div class="row wrap">${waBtn}</div></div>`;
  }
  const left = !p.paid ? daysLeft(p.until) : null;
  return `<div class="pl-panel">
    <b dir="auto">${lbl(n)} · ${esc(p.name)} <span class="pill outline">✈️ ${esc(t("pl_new"))}</span></b>
    <small>${phone ? `<span dir="ltr">${esc(phone)}</span> · ` : ""}${p.paid ? "✅ " + esc(t("pl_paid")) : left != null ? (left >= 0 ? "⏳ " + esc(t("pl_days_left", { n: left, d: dmy(p.until) })) : "⚠️ " + esc(t("pl_late"))) : ""}</small>
    <div class="row wrap">${phone ? `<a class="btn sm" href="https://wa.me/${wa(phone)}?text=${encodeURIComponent(t("pl_wa_msg", { n: first(p.name), c: c.name, s: lbl(n) }))}" target="_blank" rel="noopener">💬 WhatsApp</a>` : ""}
      ${p.paid ? `<button class="btn ghost sm" data-act="plDo" data-a="unpaid">${esc(t("pl_unpaid"))}</button>` : `<button class="btn sm green" data-act="plDo" data-a="paid">✅ ${esc(t("pl_mark_paid"))}</button>`}
      <button class="btn ghost sm danger" data-act="plDo" data-a="free">${esc(S.ui.armed === "pl" + c.id + n ? t("tap_again_delete") : t("pl_free_seat"))}</button></div></div>`;
}

function plane(ctx, c) {
  const { t, S } = ctx; const { by, m } = seatsOf(c);
  const sel = S.ui.plSel && S.ui.plSel.c === c.id ? S.ui.plSel.n : null;
  const used = by.size, free = Math.max(0, c.seats - used);
  let rows = "";
  for (let r = 0; r < Math.ceil(m / 4); r++) {
    const cell = (n) => {
      if (n > m) return `<span class="sp-seat none"></span>`;
      const p = by.get(n);
      return `<button class="sp-seat ${cellClass(p)} ${sel === n ? "pl-on" : ""}" data-act="plSeat" data-c="${esc(c.id)}" data-n="${n}"><b dir="auto">${p ? esc(first(p.name)) : "+"}</b><small>${lbl(n)}</small></button>`;
    };
    const b = r * 4; rows += `<div class="sp-row">${cell(b + 1)}${cell(b + 2)}<i class="sp-aisle">${r + 1}</i>${cell(b + 3)}${cell(b + 4)}</div>`;
  }
  const open = S.ui.plOpen === c.id;
  return `<section class="card pl">
    <button class="pl-head" data-act="plOpen" data-id="${esc(c.id)}" aria-expanded="${open}">
      <span class="grow"><b dir="auto">${esc(c.name)}</b>${c.kid ? ` <span class="pill outline">🧒</span>` : ""}${c.hidden ? ` <span class="pill outline">🙈</span>` : ""}<br><small class="muted" dir="auto">${esc([daysLabel(c.days), c.time_range].filter(Boolean).join(" · "))}</small></span>
      <span class="pl-count"><b>${c.students.length}${c.people.length ? ` +${c.people.length}` : ""}<small>/${c.seats}</small></b><small>${free ? esc(t("an_free_n", { f: free })) : esc(t("an_full"))}</small></span>
      ${icon("back", 16, open ? "down" : "fwd")}</button>
    ${open ? `<div class="sp-plane" dir="ltr"><div class="sp-front">✈︎ FRONT</div>${rows}</div>
      <div class="pl-legend"><span><i class="pl-stu"></i>${esc(t("pl_student"))}</span><span><i class="pl-due"></i>${esc(t("pl_due"))}</span><span><i class="pl-abs"></i>${esc(t("pl_abs3"))}</span><span><i class="pl-held"></i>${esc(t("pl_held"))}</span><span><i class="pl-paid"></i>${esc(t("pl_paid"))}</span><span><i class="pl-free"></i>${esc(t("pl_free"))}</span></div>
      ${sel ? panel(ctx, c, sel, by.get(sel)) : `<p class="muted small center">👆 ${esc(t("pl_tap"))}</p>`}` : ""}
  </section>`;
}

export function html(ctx) {
  const { t, S } = ctx; const list = S.data.regStaff;
  const link = location.origin + location.pathname.replace(/demo\.html$/, "") + "#anmeldung";
  const teachers = list ? [...new Set(list.map((c) => c.teacher || ""))].sort((a, b) => a.localeCompare(b)) : [];
  const tf = S.ui.plTeacher ?? "*";
  const shown = list ? list.filter((c) => tf === "*" || (c.teacher || "") === tf) : [];
  const sum = (f) => shown.reduce((a, c) => a + f(c), 0);
  return `<div class="page planes">
    <div class="row spread wrap"><h1 class="page-title">✈️ ${esc(t("pln_title"))}</h1><a class="btn ghost sm" href="#desk">${icon("back", 15, "flip")} ${esc(t("desk"))}</a></div>
    ${!list ? `<div class="skeleton row-sk"></div>` : `
    <div class="chips pl-teachers">${[["*", t("pl_all")], ...teachers.map((x) => [x, x || "–"])].map(([k, n]) => `<button class="chip ${tf === k ? "on" : ""}" data-act="plTeacher" data-k="${esc(k)}">${esc(n)}</button>`).join("")}</div>
    <div class="pl-sum"><span><b>${shown.length}</b><small>${esc(t("pl_classes"))}</small></span><span><b>${sum((c) => c.students.length)}</b><small>${esc(t("pl_students"))}</small></span><span><b>${sum((c) => c.people.length)}</b><small>✈️ ${esc(t("pl_new"))}</small></span><span><b>${sum((c) => Math.max(0, c.seats - c.students.length - c.people.length))}</b><small>${esc(t("pl_free"))}</small></span></div>
    ${shown.map((c) => plane(ctx, c)).join("") || `<p class="card muted">${esc(t("pl_none"))}</p>`}`}
    <div class="card row wrap spread"><span><b>${esc(t("pl_link"))}</b><br><small class="muted" dir="ltr">${esc(link)}</small></span><button class="btn ghost sm" data-act="plCopyLink" data-v="${esc(link)}">${esc(t("an_copy"))}</button></div>
    ${S.me.can_finance ? `<form class="card stack" data-form="plBank"><b>🏦 ${esc(t("pl_bank"))}</b><small class="muted">${esc(t("pl_bank_hint"))}</small>
      <textarea id="pl-bank" data-p rows="2" maxlength="300" dir="ltr">${esc(S.data.regBank || "")}</textarea><button class="btn sm" type="submit">${esc(t("save"))}</button></form>` : ""}
  </div>`;
}

const reload = (ctx) => ctx.load("regStaff", () => ctx.api.regStaff());
export const actions = {
  plTeacher(ctx, el) { ctx.S.ui.plTeacher = el.dataset.k; ctx.S.ui.plOpen = null; ctx.S.ui.plSel = null; ctx.render(); },
  plOpen(ctx, el) { ctx.S.ui.plOpen = ctx.S.ui.plOpen === el.dataset.id ? null : el.dataset.id; ctx.S.ui.plSel = null; ctx.render(); },
  plSeat(ctx, el) { const s = { c: el.dataset.c, n: Number(el.dataset.n) }; const cur = ctx.S.ui.plSel; ctx.S.ui.plSel = cur && cur.c === s.c && cur.n === s.n ? null : s; ctx.S.ui.armed = null; ctx.render(); },
  async plDo(ctx, el) {
    const s = ctx.S.ui.plSel; if (!s) return; const a = el.dataset.a;
    if (a === "free" && ctx.S.ui.armed !== "pl" + s.c + s.n) { ctx.S.ui.armed = "pl" + s.c + s.n; ctx.render(); return; }
    ctx.S.ui.armed = null; await ctx.act(() => ctx.api.regSet(s.c, s.n, a), ctx.t("saved")); if (a === "free") ctx.S.ui.plSel = null; reload(ctx);
  },
  async plAdd(ctx, f) {
    const s = ctx.S.ui.plSel; if (!s) return;
    await ctx.act(() => ctx.api.regSet(s.c, s.n, "add", f.querySelector("#pl-name").value.trim(), f.querySelector("#pl-phone").value.trim()), ctx.t("saved")); reload(ctx);
  },
  async plBank(ctx, f) { const v = f.querySelector("#pl-bank").value; await ctx.act(() => ctx.api.regSetBank(v), ctx.t("saved")); ctx.S.data.regBank = v.trim() || null; ctx.render(); },
  async plCopyLink(ctx, el) { try { await navigator.clipboard.writeText(el.dataset.v); toast(ctx.t("cp_copied"), "ok"); } catch (e) { toast(el.dataset.v); } },
};
