// Übungen aus den Büchern "Deutsch in Dakhla" (Arbeitsbuch A1.1 / Kursbuch A1.2).
// Welches Buch: aus dem Niveau der Gruppe (A1.1 / A1.2). Übungen der Reihe nach, Fortschritt auf dem Server (my_book).
// Bei einem Fehler: Regel auf Darija verstehen → 3 Mini-Fragen (mit Grund für JEDE falsche Antwort) → Regelheft → kommt nach 2 / 7 / 21 Tagen wieder.
// Freies Schreiben geht an die Lehrkraft (book_writes), die eine Rückmeldung gibt.
import { esc, icon, toast } from "../ui.js";
import { BOOKS, RULES, bookForCourse, loadLesson } from "../wb/books.js";

const DAY = 864e5;
const LESSONS = {}; // geladene Lektionen: "a11-1" → Lektion
const st = (ctx) => (ctx.S.data.wbState ||= { lessons: {}, nb: {}, vocab: {} });
const ui = (ctx) => (ctx.S.ui.wb ||= { view: "home" });
const lessonState = (ctx, L) => (st(ctx).lessons[L.key] ||= { done: {} });
const now = () => Date.now();

// ---------- Speichern (gesammelt, damit nicht jeder Klick an den Server geht) ----------
let saveTimer = null;
function persist(ctx) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { ctx.api.saveMyBook?.(st(ctx)).catch((e) => { console.warn(e); toast(ctx.t("wb_save_fail"), "bad"); }); }, 800);
}

// ---------- Welche Bücher hat diese Person? ----------
export function myBooks(ctx) {
  const { S } = ctx; const mine = S.courses.filter((c) => S.myCourses.includes(c.id));
  const out = []; mine.forEach((c) => { const b = bookForCourse(c); if (b && !out.includes(b)) out.push(b); });
  return out;
}

export function enter(ctx) {
  ensureLoaded(ctx);
  const u = ui(ctx); const bs = myBooks(ctx);
  if (!u.book && bs.length) u.book = bs[0].id;
  loadAll(ctx, bs);
}
// Fortschritt + eigene Texte einmal laden (auch von der Startseite aus)
export function ensureLoaded(ctx) {
  const { S, api } = ctx;
  if (!S.data.wbLoaded) { S.data.wbLoaded = true; ctx.load("wbState", () => (api.myBook ? api.myBook() : Promise.resolve({})).then((d) => ({ lessons: {}, nb: {}, vocab: {}, ...(d || {}) })).catch(() => ({ lessons: {}, nb: {}, vocab: {} }))); ctx.load("wbWrites", () => (api.myBookWrites ? api.myBookWrites() : Promise.resolve([])).catch(() => [])); }
}
// Alle fertigen Lektionen der eigenen Bücher laden (für Fortschritt und Regelheft)
export function loadAll(ctx, bs = myBooks(ctx)) {
  bs.forEach((b) => b.lessons.filter((l) => l.load && !LESSONS[`${b.id}-${l.n}`]).forEach((l) => loadLesson(b, l.n).then((L) => { if (L) { LESSONS[L.key] = L; ctx.render(); } }).catch((e) => console.warn(e))));
}

// Für die Startseite: wo steht die Person, und wie viele Regeln warten?
export function summary(ctx) {
  const s = ctx.S.data.wbState; const b = myBooks(ctx)[0]; if (!b) return null;
  const due = s ? Object.values(s.nb || {}).filter((v) => v.added && v.due <= now()).length : 0;
  const p = position(s, b);
  return { book: b, lesson: p.lesson, done: p.done, total: p.total, next: p.next, due };
}
// Wo steht jemand im Buch: erste Lektion, die noch nicht fertig ist
function position(data, b) {
  const ready = b.lessons.filter((l) => l.load);
  for (const l of ready) {
    const L = LESSONS[`${b.id}-${l.n}`]; const done = data?.lessons?.[`${b.id}-${l.n}`]?.done || {};
    if (!L) return { lesson: l.n, done: Object.keys(done).length, total: null, next: null };
    const nx = L.ex.find((e) => !done[e.id]);
    if (nx) return { lesson: l.n, done: Object.keys(done).length, total: L.ex.length, next: nx.id };
  }
  const last = ready[ready.length - 1]; const L = LESSONS[`${b.id}-${last?.n}`];
  return { lesson: last?.n, done: L?.ex.length || 0, total: L?.ex.length || null, next: null };
}
export function prefetch(ctx) { const b = myBooks(ctx)[0]; const l = b?.lessons.find((x) => x.load); if (l && !LESSONS[`${b.id}-${l.n}`]) loadLesson(b, l.n).then((L) => { if (L) { LESSONS[L.key] = L; ctx.render(); } }); }

// ---------- Antworten vergleichen ----------
const fold = (s) => s.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/Ä/g, "Ae").replace(/Ö/g, "Oe").replace(/Ü/g, "Ue").replace(/ß/g, "ss");
function same(v, answers, o = {}) {
  const list = Array.isArray(answers) ? answers : String(answers).split("|");
  const a = String(v || "").trim().replace(/\s+/g, " ");
  if (o.digits) { const d = a.replace(/\D/g, ""); return !!d && list.some((x) => x.replace(/\D/g, "") === d); }
  const n = (s) => { s = fold(String(s).replace(/…|\.\.\./g, " ").trim().replace(/\s+/g, " ").replace(/[–—]/g, "-").replace(/\s*([?!.,])\s*$/, "").replace(/\s+\?/g, "?")); return o.cs ? s : s.toLowerCase(); };
  return !!a && list.some((x) => n(x) === n(a));
}

// Übung in einzelne Antwort-Plätze zerlegen
function slots(e) {
  const out = []; const add = (id, a, rule, o = {}) => out.push({ id, a, rule: rule === undefined ? e.rule : rule, ...o });
  if (e.type === "gap" || e.type === "bank") e.items.forEach((it, i) => { const o = typeof it === "string" ? { t: it } : it; let j = 0; o.t.replace(/\{([^}]+)\}/g, (_, a) => { add(`${i}-${j++}`, a, o.r, { ex: o.ex, digits: o.digits || e.digits }); return ""; }); });
  if (e.type === "pick" || e.type === "tf" || e.type === "sentence") e.items.forEach((it, i) => add(String(i), e.type === "tf" ? (it.a ? "richtig" : "falsch") : it.a, it.r, { ex: it.ex }));
  if (e.type === "build") e.items.forEach((it, i) => add(String(i), it.a, it.r));
  if (e.type === "table") e.rows.forEach((row, i) => row.slice(1).forEach((c, j) => { if (typeof c === "string" && c.startsWith("=")) return; add(`${i}-${j}`, typeof c === "string" ? c : c.a, typeof c === "string" ? undefined : c.r); }));
  if (e.type === "order") add("0", e.lines.join(" || "), e.rule);
  if (e.type === "fix") add("0", e.a, e.rule, { cs: true });
  return out;
}
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } if (a.length > 1 && a.every((x, i) => x === i)) a.reverse(); return a; };
const firstAns = (a) => (Array.isArray(a) ? a[0] : String(a).split("|")[0]);
const NOSCORE = ["listen", "oral", "vocab", "words", "write", "read"];

function curLesson(ctx) { const u = ui(ctx); return LESSONS[`${u.book}-${u.lesson}`] || null; }
function startEx(ctx, id, fresh) {
  const L = curLesson(ctx); const e = L.ex.find((x) => x.id === id); const u = ui(ctx);
  const cur = { id, vals: {}, res: {}, tries: {}, seq: {}, found: [], sel: null, checked: false, fresh: !!fresh, msg: "" };
  slots(e).forEach((s) => { if (s.ex) { cur.vals[s.id] = firstAns(s.a); cur.res[s.id] = "ok"; } });
  if (e.type === "order") cur.order = shuffle(e.lines.map((_, i) => i));
  if (e.type === "build") e.items.forEach((it, i) => { cur.seq[i] = []; cur["sh" + i] = shuffle(it.w.map((_, k) => k)); });
  u.cur = cur; u.view = "ex"; u.fl = null; window.scrollTo(0, 0); ctx.render();
}

// ---------- Ansichten ----------
export function html(ctx) {
  const { t, S } = ctx; const u = ui(ctx); const bs = myBooks(ctx);
  if (S.me.role === "parent") return parentView(ctx);
  if (!bs.length) return `<div class="page wb"><h1 class="page-title">${icon("book", 26)} ${esc(t("wb_title"))}</h1><div class="empty">${icon("book", 40)}<p>${esc(t("wb_none"))}</p></div><a class="btn sec" href="#learn">${esc(t("wb_to_learn"))}</a></div>`;
  if (!S.data.wbState) return `<div class="page wb"><div class="skeleton row-sk"></div><div class="skeleton row-sk"></div></div>`;
  const main = u.view === "home" || !curLesson(ctx) ? homeView(ctx, bs) : u.view === "lesson" ? lessonView(ctx) : u.view === "nb" ? notebookView(ctx) : exView(ctx);
  return main + sheet(ctx);
}

function dueRules(ctx) { return Object.entries(st(ctx).nb || {}).filter(([k, v]) => v.added && v.due <= now() && RULES[k]); }

function homeView(ctx, bs) {
  const { t } = ctx; const u = ui(ctx); const B = bs.find((b) => b.id === u.book) || bs[0]; const d = dueRules(ctx);
  return `<div class="page wb">
    ${bs.length > 1 ? `<div class="seg">${bs.map((b) => `<button class="${b.id === B.id ? "on" : ""}" data-act="wbBook" data-k="${b.id}">${esc(b.level)}</button>`).join("")}</div>` : ""}
    <div class="wb-cover"><img src="${B.cover}" alt="Deutsch in Dakhla ${esc(B.level)} · ${esc(B.kind)}"><span class="wb-lvtag">${esc(B.level)}</span></div>
    ${d.length ? `<div class="wb-due"><span class="wb-due-ic">🔁</span><div class="grow"><b>${esc(t("wb_due", { n: d.length }))}</b><small class="muted">${esc(t("wb_due_hint"))}</small></div><button class="btn sm" data-act="wbReview">${esc(t("wb_review"))}</button></div>` : ""}
    <div class="wb-list">${B.lessons.map((l, i) => {
      if (!l.load) return `<div class="wb-lrow lock"><span class="wb-lnum">${l.n}</span><span class="grow"><b dir="ltr">${esc(l.title)}</b><small class="muted">🔒 ${esc(t("wb_soon"))}</small></span></div>`;
      const L = LESSONS[`${B.id}-${l.n}`]; const done = Object.keys(st(ctx).lessons[`${B.id}-${l.n}`]?.done || {}).length; const tot = L?.ex.length || 0;
      return `<button class="wb-lrow" data-act="wbLesson" data-n="${l.n}" data-b="${B.id}"><span class="wb-lnum">${l.n}</span><span class="grow"><b dir="ltr">${esc(l.title)}</b>${tot ? `<div class="wb-prog"><i style="width:${Math.round(done / tot * 100)}%"></i></div><small class="muted">${esc(t("wb_count", { a: done, b: tot }))}</small>` : ""}</span>${icon("back", 16, "fwd")}</button>`;
    }).join("")}</div>
    <div class="row wrap" style="gap:8px"><button class="btn sec grow" data-act="wbNb">📒 ${esc(t("wb_nb"))}</button><a class="btn sec grow" href="#learn">${esc(t("wb_to_learn"))}</a></div>
  </div>`;
}

function lessonView(ctx) {
  const { t } = ctx; const L = curLesson(ctx); const ls = lessonState(ctx, L);
  const isDone = (e) => !!ls.done[e.id]; const nx = L.ex.find((e) => !isDone(e)); const done = L.ex.filter(isDone).length;
  const writes = ctx.S.data.wbWrites || [];
  let last = ""; let rows = "";
  L.ex.forEach((e, i) => {
    if (e.sec !== last) { rows += `${last ? "</div>" : ""}<div class="wb-sec"><span dir="ltr">${"ABCDE".includes(e.sec) && e.sec.length === 1 ? e.sec + " · " : ""}${esc(L.secs[e.sec] || e.sec)}</span></div><div class="wb-list">`; last = e.sec; }
    const lock = !L.ex.slice(0, i).every(isDone); const w = writes.filter((x) => x.lesson === L.key && x.ex_id === e.id).pop();
    const ic = isDone(e) ? (e.type === "write" ? (w?.feedback != null ? (w.ok ? "✅" : "↩️") : "📨") : "✅") : lock ? "🔒" : e === nx ? "▶️" : "⚪";
    const tic = e.type === "listen" || e.audio ? "🎧 " : e.type === "write" ? "✍️ " : e.type === "vocab" ? "📖 " : "";
    const d = ls.done[e.id];
    rows += `<button class="wb-exrow ${e === nx ? "next" : ""} ${lock ? "lock" : ""}" ${lock ? "disabled" : `data-act="wbEx" data-id="${esc(e.id)}"`}><span class="wb-exn" dir="ltr">${esc(e.id)}</span><span class="grow small"><span dir="ltr" class="wb-de">${tic}${esc(e.de)}</span>${d && d.max ? `<small class="muted">${d.score}/${d.max}</small>` : ""}</span><span class="wb-st">${ic}</span></button>`;
  });
  return `<div class="page wb">
    <button class="link-btn" data-act="wbHome">${icon("back", 16, "flip")} ${esc(t("wb_title"))}</button>
    <section class="card stack"><h2 dir="ltr" style="margin:0">Lektion ${L.n} · ${esc(L.title)}</h2><small class="muted">${esc(L.ar || "")}</small>
      <div class="wb-prog"><i style="width:${Math.round(done / L.ex.length * 100)}%"></i></div><small class="muted">${esc(t("wb_count", { a: done, b: L.ex.length }))} · ${esc(t("wb_in_order"))}</small>
      ${nx ? `<button class="btn" data-act="wbEx" data-id="${esc(nx.id)}">▶ ${esc(t("wb_continue"))}: <span dir="ltr">${esc(nx.id)}</span></button>` : `<div class="wb-ok">🎉 ${esc(t("wb_lesson_done", { n: L.n }))}</div>`}
    </section>
    ${rows}</div>
  </div>`;
}

function audioBox(e) {
  let h = e.img ? `<img class="wb-img" src="assets/wb/${esc(e.img)}.jpg" alt="">` : "";
  const src = (k) => (k.startsWith("ab") ? `audio/ab/${k}.mp3` : `audio/kb12/${k}.mp3`);
  const tag = (k) => (k.startsWith("ab") ? "AB " : "") + k.slice(2).replace("-", ".").replace(/s$/, " 🎵");
  const one = (k) => `<div class="wb-audio"><span class="wb-tag" dir="ltr">🎧 ${esc(tag(k))}</span><audio controls preload="none" src="${src(k)}"></audio></div>`;
  return e.audio ? h + one(e.audio) + (e.audio2 ? one(e.audio2) : "") : h;
}

function gapHTML(cur, t, i, sel) {
  let j = 0;
  return esc(t).replace(/\{([^}]+)\}/g, (_, a) => {
    const id = `${i}-${j++}`, v = cur.vals[id] || "", r = cur.res[id] || "", dis = r === "ok" || r === "shown" ? "disabled" : ""; const ans = a.split("|")[0].replace(/&amp;/g, "&");
    if (sel) return `<select class="wb-g ${r === "shown" ? "ok" : r}" id="wb-${id}" data-change="wbIn" data-s="${id}" ${dis}><option value=""></option>${sel.map((b) => `<option ${b === v ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>`;
    return `<input class="wb-g ${ans.length <= 2 ? "letter" : ""} ${r === "shown" ? "ok" : r}" id="wb-${id}" data-input="wbIn" data-s="${id}" value="${esc(r === "shown" ? ans : v)}" ${dis} autocomplete="off" autocapitalize="off" spellcheck="false" size="${Math.max(3, ans.length + 1)}">`;
  });
}

function fb(ctx, cur, ids, byId) {
  const { t } = ctx; const bad = ids.filter((id) => cur.res[id] === "bad"), shown = ids.filter((id) => cur.res[id] === "shown");
  if (!bad.length && !shown.length) return "";
  const s = byId[bad[0] || shown[0]]; const rule = s.rule && RULES[s.rule] ? s.rule : null;
  if (shown.length && !bad.length) return `<div class="wb-fb">${esc(t("wb_right_is"))} <b class="wb-ans" dir="ltr">${esc(firstAns(s.a).replace(" || ", " → "))}</b>${rule ? ` <button class="wb-why" data-act="wbWhy" data-r="${rule}" data-s="${s.id}">📒 ${esc(t("wb_why"))}</button>` : ""}</div>`;
  return `<div class="wb-fb">❌ ${esc(t("wb_wrong"))}${rule ? ` <button class="wb-why" data-act="wbWhy" data-r="${rule}" data-s="${s.id}">💡 ${esc(t("wb_explain"))}</button>` : ` <button class="wb-why" data-act="wbRetry">${esc(t("wb_retry"))}</button>`}</div>`;
}

function score(L, cur) { const e = L.ex.find((x) => x.id === cur.id); const ss = slots(e).filter((s) => !s.ex); return { s: ss.filter((s) => !cur.tries[s.id]).length, m: ss.length }; }

function exView(ctx) {
  const { t } = ctx; const L = curLesson(ctx); const u = ui(ctx); const cur = u.cur; const e = L.ex.find((x) => x.id === cur.id); const i = L.ex.indexOf(e);
  const ss = slots(e); const byId = Object.fromEntries(ss.map((s) => [s.id, s])); const ls = lessonState(ctx, L);
  let body = "";
  if (e.text && e.type !== "listen") body += `<div class="wb-text" dir="ltr">${esc(e.text)}</div>`;
  body += audioBox(e);
  if (e.type === "gap" || e.type === "bank") {
    if (e.type === "bank") body += `<div class="wb-chips" style="margin-bottom:8px">${e.bank.map((b) => `<span class="wb-chip">${esc(b)}</span>`).join("")}</div>`;
    body += e.items.map((it, k) => { const o = typeof it === "string" ? { t: it } : it; const ids = ss.filter((s) => s.id.startsWith(k + "-")).map((s) => s.id);
      return `<div class="wb-item"><div dir="ltr" class="wb-de">${gapHTML(cur, o.t, k, e.type === "bank" ? e.bank : null)}${o.ex ? ` <small class="muted">(${esc(t("wb_example"))})</small>` : ""}</div>${fb(ctx, cur, ids, byId)}</div>`; }).join("");
  }
  if (e.type === "pick" || e.type === "tf") body += e.items.map((it, k) => {
    const opts = e.type === "tf" ? ["richtig", "falsch"] : it.o || e.opts, id = String(k), r = cur.res[id], v = cur.vals[id]; const okList = [].concat(byId[id].a);
    return `<div class="wb-item"><div class="wb-de" dir="ltr">${esc(it.p)}${it.ex ? ` <small class="muted">(${esc(t("wb_example"))})</small>` : ""}</div><div class="wb-chips">${opts.map((o) => {
      const on = v === o, cls = r === "shown" && okList.includes(o) ? "ok" : on ? (r === "ok" ? "ok" : r === "bad" ? "bad" : "on") : "";
      return `<button class="wb-chip ${cls}" ${r === "ok" || r === "shown" ? "disabled" : `data-act="wbPick" data-s="${id}" data-v="${esc(o)}"`}>${e.type === "tf" ? (o === "richtig" ? "✔ richtig" : "✘ falsch") : esc(o)}</button>`; }).join("")}</div>${fb(ctx, cur, [id], byId)}</div>`;
  }).join("");
  if (e.type === "sentence") body += e.items.map((it, k) => { const id = String(k), r = cur.res[id];
    return `<div class="wb-item"><div class="wb-de" dir="ltr">${esc(it.p)}</div><input class="wb-full ${r === "shown" ? "ok" : r || ""}" id="wb-${id}" data-input="wbIn" data-s="${id}" dir="ltr" value="${esc(r === "shown" ? it.a[0] : cur.vals[id] || "")}" ${r === "ok" || r === "shown" || it.ex ? "disabled" : ""} autocomplete="off" spellcheck="false">${fb(ctx, cur, [id], byId)}</div>`; }).join("");
  if (e.type === "build") body += e.items.map((it, k) => { const id = String(k), r = cur.res[id], seq = cur.seq[k], fixed = r === "ok" || r === "shown"; const sh = cur["sh" + k];
    const shownSeq = r === "shown" ? it.a[0].split(" ") : seq.map((x) => it.w[x]);
    return `<div class="wb-item"><div class="wb-seq ${r === "shown" ? "ok" : r || ""}">${shownSeq.map((w, q) => `<button class="wb-chip on" ${fixed ? "disabled" : `data-act="wbUnb" data-k="${k}" data-q="${q}"`}>${esc(w)}</button>`).join("") || `<small class="muted">${esc(t("wb_tap_words"))}</small>`}</div>
      ${fixed ? "" : `<div class="wb-chips">${sh.map((x) => `<button class="wb-chip ${seq.includes(x) ? "used" : ""}" ${seq.includes(x) ? "disabled" : `data-act="wbBld" data-k="${k}" data-x="${x}"`}>${esc(it.w[x])}</button>`).join("")}</div>`}${fb(ctx, cur, [id], byId)}</div>`; }).join("");
  if (e.type === "order") { const seq = cur.seq.o || [], r = cur.res["0"];
    body += `<small class="muted">${esc(t("wb_order_hint"))}</small>` + cur.order.map((x) => { const pos = seq.indexOf(x);
      return `<button class="btn sec wb-oline ${r === "ok" || r === "shown" ? "ok" : r === "bad" ? "bad" : ""}" dir="ltr" ${r === "ok" || r === "shown" ? "disabled" : `data-act="wbOrd" data-x="${x}"`}><b>${r === "shown" ? x + 1 : pos >= 0 ? pos + 1 : "☐"}</b>&nbsp; ${esc(e.lines[x])}</button>`; }).join("") + fb(ctx, cur, ["0"], byId); }
  if (e.type === "table") {
    body += `<div class="wb-tablewrap"><table class="wb-t" dir="ltr"><tr>${e.cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr>${e.rows.map((row, k) => `<tr><td><b>${esc(row[0])}</b></td>${row.slice(1).map((c, j) => {
      if (typeof c === "string" && c.startsWith("=")) return `<td>${esc(c.slice(1))}</td>`;
      const id = `${k}-${j}`, r = cur.res[id], v = cur.vals[id] || "", a = typeof c === "string" ? c : c.a, dis = r === "ok" || r === "shown" ? "disabled" : "";
      if (e.pickCells) return `<td><select class="wb-g ${r === "shown" ? "ok" : r || ""}" id="wb-${id}" data-change="wbIn" data-s="${id}" ${dis}><option></option>${(e.choices[e.cols[j + 1]] || e.choices[row[0]]).map((o) => `<option ${(r === "shown" ? a : v) === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></td>`;
      return `<td><input class="wb-g ${r === "shown" ? "ok" : r || ""}" id="wb-${id}" data-input="wbIn" data-s="${id}" value="${esc(r === "shown" ? firstAns(a) : v)}" ${dis} autocomplete="off" autocapitalize="off" spellcheck="false"></td>`; }).join("")}</tr>`).join("")}</table></div>`;
    const bad = ss.filter((s) => cur.res[s.id] === "bad" || cur.res[s.id] === "shown"); if (bad.length) body += fb(ctx, cur, [bad[0].id], byId);
  }
  if (e.type === "fix") { const r = cur.res["0"];
    body += `<textarea class="wb-area ${r === "shown" ? "ok" : r || ""}" id="wb-fix" data-input="wbIn" data-s="0" dir="ltr" ${r === "ok" || r === "shown" ? "disabled" : ""} spellcheck="false" autocapitalize="off">${esc(r === "shown" ? e.a : cur.vals["0"] ?? e.text)}</textarea>${r === "bad" ? diff(ctx, cur.vals["0"], e.a) : ""}${fb(ctx, cur, ["0"], byId)}`; }
  if (e.type === "words") body += `<div class="wb-grid" dir="ltr" style="grid-template-columns:repeat(${e.grid[0].length},1fr)">${e.grid.map((row, y) => [...row].map((c, x) => { const k = y + "," + x;
      return `<button data-act="wbCell" data-k="${k}" class="${cur.sel === k ? "sel" : ""} ${cur.found.some((f) => f.cells.includes(k)) ? "found" : ""}">${c}</button>`; }).join("")).join("")}</div>
    <small class="muted">${esc(t("wb_words_hint"))}</small>
    <div class="wb-chips" style="justify-content:center">${e.answers.map((w) => { const f = cur.found.some((x) => x.w === w); return `<span class="wb-chip ${f ? "on" : ""}">${f ? esc(w) : "?".repeat(w.length)}</span>`; }).join("")}</div><div class="wb-big">${cur.found.length} / ${e.answers.length}</div>`;
  if (e.type === "read" && e.rule && RULES[e.rule]) body += `<button class="wb-why" data-act="wbOpenRule" data-r="${e.rule}">📒 ${esc(t("wb_rule_darija"))}</button>`;
  if (e.type === "listen") body += `${e.text ? `<div class="wb-text wb-say" dir="ltr">${esc(e.text)}</div>` : ""}<div class="wb-hint">${esc(t("wb_listen_how"))}</div>
    <div class="row" style="gap:8px"><button class="btn sec grow" data-act="wbRec">${cur.recOn ? "⏹️ " + esc(t("wb_rec_stop")) : "🎙️ " + esc(t("wb_rec"))}</button>${cur.recUrl ? `<audio controls src="${cur.recUrl}" class="grow"></audio>` : ""}</div>`;
  if (e.type === "oral") body += `<div class="wb-chips" dir="ltr">${e.words.map((w) => `<span class="wb-chip">${esc(w)}</span>`).join("")}</div><div class="wb-hint">${esc(t("wb_oral_hint"))}</div>`;
  if (e.type === "write") { const w = (ctx.S.data.wbWrites || []).filter((x) => x.lesson === L.key && x.ex_id === e.id).pop(); const waiting = w && (w.feedback == null || w.ok);
    if (w && w.feedback != null) body += `<div class="wb-note ${w.ok ? "good" : "again"}"><b>${w.ok ? "✅ " + esc(t("wb_fb_ok")) : "↩️ " + esc(t("wb_fb_again"))}</b><div dir="auto">${esc(w.feedback)}</div></div>`;
    body += `<small class="muted">${esc(t("wb_help"))}: <span dir="ltr">${esc(e.hint)}</span></small><textarea class="wb-area" id="wb-w" data-input="wbIn" data-s="w" dir="ltr" ${waiting ? "disabled" : ""} spellcheck="false">${esc(cur.vals.w ?? (waiting ? w.text : ""))}</textarea>
    ${w && w.feedback == null ? `<div class="wb-ok">📨 ${esc(t("wb_sent"))}</div>` : ""}${w && w.feedback != null ? `<div class="wb-hint"><b>${esc(t("wb_model"))}:</b> <span dir="ltr">${esc(e.model)}</span></div>` : ""}`; }
  if (e.type === "vocab") body += e.groups.map(([g, ws]) => `<div class="wb-sec" dir="ltr">${esc(g)}</div><div class="wb-list">${ws.map((w) => { const v = st(ctx).vocab[w] || {};
    return `<div class="wb-vrow"><button class="icon-btn" data-act="wbSay" data-w="${esc(w)}" aria-label="🔊">🔊</button><span class="w" dir="ltr">${esc(w)}</span><input id="wbv-${esc(w).replace(/\W/g, "")}" data-change="wbVocab" data-w="${esc(w)}" value="${esc(v.m || "")}" placeholder="${esc(t("wb_my_lang"))}" dir="auto"><button class="icon-btn" data-act="wbLearn" data-w="${esc(w)}">${v.ok ? "✅" : "⬜"}</button></div>`; }).join("")}</div>`).join("");

  const allOk = ss.length && ss.every((s) => cur.res[s.id] === "ok" || cur.res[s.id] === "shown");
  let bottom;
  if (ls.done[e.id] && !cur.checked && !cur.fresh && e.type !== "write") bottom = `<button class="btn sec" data-act="wbRedo">🔄 ${esc(t("wb_redo"))}</button><button class="btn" data-act="wbNext">${esc(t("wb_next"))} ←</button>`;
  else if (e.type === "write") { const w = (ctx.S.data.wbWrites || []).filter((x) => x.lesson === L.key && x.ex_id === e.id).pop(); bottom = w && (w.feedback == null || w.ok) ? `<button class="btn" data-act="wbNext">${esc(t("wb_next"))} ←</button>` : `<button class="btn" data-act="wbSend">📨 ${esc(t("wb_send"))}</button>`; }
  else if (["listen", "oral", "vocab", "read"].includes(e.type)) bottom = `<button class="btn" data-act="wbFinish">✓ ${esc(t(e.type === "vocab" ? "wb_done_vocab" : e.type === "read" ? "wb_done_read" : "wb_done_it"))} ←</button>`;
  else if (e.type === "words") bottom = cur.found.length === e.answers.length ? `<button class="btn" data-act="wbFinish">🎉 ${esc(t("wb_next"))} ←</button>` : `<button class="btn sec" data-act="wbHintWord">💡 ${esc(t("wb_give_word"))}</button>`;
  else bottom = allOk ? `<button class="btn" data-act="wbFinish">🎉 ${esc(t("wb_next"))} ←</button>` : `<button class="btn" data-act="wbCheck">✓ ${esc(t("wb_check"))}</button>`;
  const result = allOk && cur.checked ? (() => { const sc = score(L, cur); return `<div class="wb-ok">${sc.s === sc.m ? "🎉 " + esc(t("wb_perfect")) : "👍 " + esc(t("wb_score", { a: sc.s, b: sc.m }))}</div>`; })() : "";
  return `<div class="page wb">
    <div class="row spread"><button class="link-btn" data-act="wbBackLesson">${icon("back", 16, "flip")} Lektion ${L.n}</button><small class="muted" dir="ltr">${i + 1} / ${L.ex.length}</small></div>
    <div class="wb-prog"><i style="width:${Math.round(i / L.ex.length * 100)}%"></i></div>
    <section class="card stack"><p class="wb-instr" dir="ltr"><span class="wb-exn">${esc(e.id)}</span> ${esc(e.de)}</p><p class="muted small" style="margin:0">${esc(e.ar)}</p>${result}${body}${cur.msg ? `<div class="wb-hint warn">${esc(cur.msg)}</div>` : ""}</section>
    <div class="wb-bottom">${bottom}</div>
  </div>`;
}

function diff(ctx, v, a) {
  const vw = String(v || "").trim().split(/\s+/), aw = a.split(/\s+/);
  return `<div class="wb-mine" dir="ltr">${aw.map((w, i) => vw[i] === w ? esc(w) : `<b class="wb-bad-w">${esc(vw[i] || "…")}</b>`).join(" ")}</div><small class="muted">${esc(ctx.t("wb_diff_hint"))}</small>`;
}

// ---------- Erklärung: verstehen → üben → Heft ----------
function sheet(ctx) {
  const { t } = ctx; const fl = ui(ctx).fl; if (!fl) return "";
  const r = RULES[fl.rule]; if (!r) return ""; const rev = fl.mode === "review";
  const steps = rev || fl.mode === "read" ? "" : `<div class="wb-steps">${[1, 2, 3].map((n) => `<span class="${fl.step === n ? "on" : ""}">${n} · ${esc(t("wb_step" + n))}</span>`).join("")}</div>`;
  let b = "";
  if (fl.step === 1) b = `<h2 style="margin:0">${esc(r.t)}</h2><small class="muted" dir="ltr">${esc(r.de)}</small>
    ${fl.mine ? `<div class="wb-mine">${esc(t("wb_you_wrote"))}: <b dir="ltr">${esc(fl.mine)}</b></div>` : ""}
    <div class="wb-dar">${esc(r.dar)}</div>
    <table class="wb-r" ${r.ltr ? 'dir="ltr"' : ""}>${r.tab.map((row) => `<tr><td>${esc(row[0])}</td><td class="de" dir="ltr">${esc(row[1])}</td><td class="muted" dir="ltr">${esc(row[2] || "")}</td></tr>`).join("")}</table>
    <div class="wb-hint warn">💡 ${esc(r.trick)}</div>
    <button class="btn" data-act="wbFl2">${esc(fl.mode === "read" ? t("wb_close") : t("wb_try3"))}</button>`;
  if (fl.step === 2) { const p = r.pr[fl.q], ok = p.o[0];
    b = `<h3 style="margin:0">${esc(r.t)}</h3><small class="muted">${esc(t("wb_q_of", { a: fl.q + 1, b: r.pr.length }))}</small>
    <div class="wb-big" dir="auto">${esc(p.q)}</div>
    <div class="wb-chips" style="justify-content:center">${fl.order[fl.q].map((k) => { const o = p.o[k], on = fl.picked === o;
      return `<button class="wb-chip ${fl.picked ? (o === ok ? "ok" : on ? "bad" : "") : ""}" ${fl.picked ? "disabled" : `data-act="wbFlPick" data-v="${esc(o)}"`}>${esc(o)}</button>`; }).join("")}</div>
    ${fl.picked ? (fl.picked === ok ? `<div class="wb-ok">✅ ${esc(t("wb_good"))}</div>` : `<div class="wb-hint warn">❌ <b dir="ltr">${esc(fl.picked)}</b>: ${esc((p.w && p.w[p.o.indexOf(fl.picked)]) || t("wb_wrong"))}<br>✅ ${esc(t("wb_right_is"))} <b dir="ltr">${esc(ok)}</b></div>`)
      + `<button class="btn" data-act="wbFlNext">${esc(fl.q < r.pr.length - 1 ? t("wb_next_q") : t("wb_go_on"))} ←</button>` : ""}`; }
  if (fl.step === 3) { const n = st(ctx).nb[fl.rule];
    b = rev ? `<div class="wb-big">${fl.wrongs ? "👍 " + esc(t("wb_rev_soon")) : "🎉 " + esc(t("wb_rev_good"))}</div><small class="muted">${esc(t("wb_next_rev"))}: ${esc(daysTxt(ctx, n.due))}</small><button class="btn" data-act="wbFlClose">${esc(t("wb_close"))}</button>`
      : `<div class="wb-big">📒 ${esc(t("wb_added"))}</div><div class="wb-note"><b>${esc(r.t)}</b><small class="muted">💡 ${esc(r.trick)}</small></div><small class="muted">${esc(t("wb_comes_back"))}</small>
      <button class="btn" data-act="wbFlClose">${fl.slotId != null ? "✏️ " + esc(t("wb_try_again_ex")) : esc(t("wb_close"))}</button>`; }
  return `<div class="wb-sheet"><div class="wb-box">${steps}${b}</div></div>`;
}
function daysTxt(ctx, ts) { const d = Math.round((ts - now()) / DAY); return d <= 0 ? ctx.t("wb_today") : d === 1 ? ctx.t("wb_tomorrow") : ctx.t("wb_in_days", { n: d }); }
const flFor = (rule, extra) => ({ rule, step: 1, q: 0, picked: null, mode: "learn", wrongs: 0, mine: "", order: RULES[rule].pr.map((p) => shuffle(p.o.map((_, i) => i))), ...extra });

function notebookView(ctx) {
  const { t } = ctx; const list = Object.entries(st(ctx).nb || {}).filter(([k, v]) => v.added && RULES[k]).sort((a, b) => a[1].due - b[1].due);
  return `<div class="page wb">
    <button class="link-btn" data-act="wbHome">${icon("back", 16, "flip")} ${esc(t("wb_title"))}</button>
    <h1 class="page-title">📒 ${esc(t("wb_nb"))}</h1>
    ${list.length ? list.map(([k, v]) => { const r = RULES[k], due = v.due <= now();
      return `<section class="card stack"><div class="row spread"><b>${esc(r.t)}</b><span class="pill ${due ? "gold" : "green"}">${due ? "🔁 " + esc(t("wb_review")) : esc(daysTxt(ctx, v.due))}</span></div>
        <small class="muted" dir="ltr">${esc(r.de)}</small><small>💡 ${esc(r.trick)}</small><small class="muted">${esc(t("wb_mistakes", { n: v.n }))}</small>
        <div class="row" style="gap:8px"><button class="btn sec sm" data-act="wbOpenRule" data-r="${k}">📖 ${esc(t("wb_read_again"))}</button>${due ? `<button class="btn sm" data-act="wbRevRule" data-r="${k}">🔁 ${esc(t("wb_review"))}</button>` : ""}</div></section>`; }).join("")
      : `<div class="empty"><p>${esc(t("wb_nb_empty"))}</p></div>`}
  </div>`;
}

// Eltern: Übersicht pro Kind (die Übungen macht das Kind mit seinem eigenen Konto)
function parentView(ctx) {
  const { t, S } = ctx; const cards = S.data.myCards;
  if (!cards) { ctx.load("myCards", () => ctx.api.myCards ? ctx.api.myCards() : Promise.resolve([])); return `<div class="page"><div class="skeleton row-sk"></div></div>`; }
  return `<div class="page wb"><h1 class="page-title">${icon("book", 26)} ${esc(t("wb_title"))}</h1>
    ${cards.map((c) => { const b = bookForCourse({ name: c.course, level: c.course_level, language: c.language }); const s = bookStats(c.book, b);
      return `<section class="card stack"><b>${esc(c.name)}</b><small class="muted" dir="ltr">${esc(c.course || "")}</small>${b ? `<small dir="ltr">Deutsch in Dakhla ${esc(b.level)} · ${esc(b.kind)}</small><div class="wb-prog"><i style="width:${s.pct}%"></i></div><small class="muted">${esc(t("wb_child_done", { n: s.done }))}</small>` : `<small class="muted">${esc(t("wb_none_child"))}</small>`}</section>`; }).join("") || `<div class="empty"><p>${esc(t("wb_none"))}</p></div>`}
  </div>`;
}
export function bookStats(data, b) {
  const all = Object.values(data?.lessons || {}).reduce((a, x) => a + Object.keys(x.done || {}).length, 0);
  const p = b ? position(data, b) : {};
  return { done: all, total: p.total, pct: p.total ? Math.round(p.done / p.total * 100) : 0, lesson: p.lesson };
}

// ---------- Prüfen ----------
function filled(e, cur, s) {
  if (e.type === "build") return cur.seq[s.id].length > 0;
  if (e.type === "order") return (cur.seq.o || []).length === e.lines.length;
  if (e.type === "fix") return true;
  return String(cur.vals[s.id] || "").trim() !== "";
}
function check(ctx) {
  const { t } = ctx; const L = curLesson(ctx); const cur = ui(ctx).cur; const e = L.ex.find((x) => x.id === cur.id); const ss = slots(e);
  const empty = ss.filter((s) => cur.res[s.id] !== "ok" && cur.res[s.id] !== "shown" && !filled(e, cur, s));
  if (empty.length) { cur.msg = "✋ " + t("wb_fill_all", { n: empty.length }); ctx.render(); return; }
  cur.msg = "";
  ss.forEach((s) => {
    if (cur.res[s.id] === "ok" || cur.res[s.id] === "shown") return;
    let v = cur.vals[s.id];
    if (e.type === "build") v = cur.seq[s.id].map((x) => e.items[s.id].w[x]).join(" ");
    if (e.type === "order") v = (cur.seq.o || []).map((x) => e.lines[x]).join(" || ");
    if (e.type === "fix") v = cur.vals["0"] ?? e.text;
    const ok = e.type === "order" ? v === s.a : same(v, s.a, { digits: s.digits, cs: s.cs });
    if (ok) cur.res[s.id] = "ok";
    else {
      cur.tries[s.id] = (cur.tries[s.id] || 0) + 1; cur.res[s.id] = cur.tries[s.id] >= 2 ? "shown" : "bad";
      if (s.rule && RULES[s.rule]) { const n = st(ctx).nb[s.rule] ||= { n: 0 }; n.n++; n.last = now(); }
    }
  });
  cur.checked = true; persist(ctx); ctx.render();
}
function finish(ctx) {
  const L = curLesson(ctx); const cur = ui(ctx).cur; const e = L.ex.find((x) => x.id === cur.id); const ls = lessonState(ctx, L);
  const sc = NOSCORE.includes(e.type) ? { s: 0, m: 0 } : score(L, cur);
  if (!ls.done[e.id] || cur.checked) ls.done[e.id] = { score: sc.s, max: sc.m, at: now() };
  persist(ctx); next(ctx);
}
function next(ctx) { const L = curLesson(ctx); const i = L.ex.findIndex((x) => x.id === ui(ctx).cur.id); const n = L.ex[i + 1]; if (n) startEx(ctx, n.id); else { ui(ctx).view = "lesson"; ctx.render(); } }

let mr = null;
export const actions = {
  wbBook(ctx, el) { ui(ctx).book = el.dataset.k; ctx.render(); },
  async wbLesson(ctx, el) {
    const u = ui(ctx); const b = BOOKS.find((x) => x.id === el.dataset.b); const n = Number(el.dataset.n);
    const L = await loadLesson(b, n); if (!L) return; LESSONS[L.key] = L; u.book = b.id; u.lesson = n; u.view = "lesson"; window.scrollTo(0, 0); ctx.render();
  },
  wbHome(ctx) { ui(ctx).view = "home"; ctx.render(); },
  wbNb(ctx) { ui(ctx).view = "nb"; ctx.render(); },
  wbBackLesson(ctx) { ui(ctx).view = "lesson"; ui(ctx).fl = null; ctx.render(); },
  wbEx(ctx, el) { startEx(ctx, el.dataset.id); },
  wbRedo(ctx) { startEx(ctx, ui(ctx).cur.id, true); },
  wbNext(ctx) { next(ctx); },
  wbIn(ctx, el) { const cur = ui(ctx).cur; if (!cur) return; cur.vals[el.dataset.s] = el.value; if (cur.res[el.dataset.s] === "bad") { cur.res[el.dataset.s] = ""; el.classList.remove("bad"); } },
  wbPick(ctx, el) { const cur = ui(ctx).cur; cur.msg = ""; cur.vals[el.dataset.s] = el.dataset.v; if (cur.res[el.dataset.s] === "bad") cur.res[el.dataset.s] = ""; ctx.render(); },
  wbBld(ctx, el) { const cur = ui(ctx).cur; cur.seq[el.dataset.k].push(Number(el.dataset.x)); if (cur.res[el.dataset.k] === "bad") cur.res[el.dataset.k] = ""; ctx.render(); },
  wbUnb(ctx, el) { ui(ctx).cur.seq[el.dataset.k].splice(Number(el.dataset.q), 1); ctx.render(); },
  wbOrd(ctx, el) { const cur = ui(ctx).cur; const s = cur.seq.o ||= []; const x = Number(el.dataset.x); const p = s.indexOf(x); if (p >= 0) s.splice(p); else s.push(x); if (cur.res["0"] === "bad") cur.res["0"] = ""; ctx.render(); },
  wbCheck(ctx) { check(ctx); },
  wbRetry(ctx) { const cur = ui(ctx).cur; Object.keys(cur.res).forEach((k) => { if (cur.res[k] === "bad") cur.res[k] = ""; }); ctx.render(); },
  wbFinish(ctx) { finish(ctx); },
  wbWhy(ctx, el) {
    const L = curLesson(ctx); const cur = ui(ctx).cur; const e = L.ex.find((x) => x.id === cur.id); const s = slots(e).find((x) => x.id === el.dataset.s);
    const mine = !s ? "" : e.type === "build" ? cur.seq[s.id].map((x) => e.items[s.id].w[x]).join(" ") : e.type === "order" ? "" : cur.vals[s.id] || "";
    ui(ctx).fl = flFor(el.dataset.r, { slotId: el.dataset.s, mine, mode: cur.res[el.dataset.s] === "shown" ? "learnShown" : "learn" }); ctx.render();
  },
  wbOpenRule(ctx, el) { ui(ctx).fl = flFor(el.dataset.r, { mode: "read" }); if (ui(ctx).view !== "ex") { ui(ctx).back = ui(ctx).view; } ctx.render(); },
  wbRevRule(ctx, el) { ui(ctx).fl = flFor(el.dataset.r, { mode: "review", step: 2 }); ctx.render(); },
  wbReview(ctx) { const d = dueRules(ctx); if (!d.length) return; ui(ctx).fl = flFor(d[0][0], { mode: "review", step: 2 }); ctx.render(); },
  wbFl2(ctx) { const fl = ui(ctx).fl; if (fl.mode === "read") { ui(ctx).fl = null; } else fl.step = 2; ctx.render(); },
  wbFlPick(ctx, el) { const fl = ui(ctx).fl; fl.picked = el.dataset.v; if (fl.picked !== RULES[fl.rule].pr[fl.q].o[0]) fl.wrongs++; ctx.render(); },
  wbFlNext(ctx) {
    const fl = ui(ctx).fl; const r = RULES[fl.rule];
    if (fl.q < r.pr.length - 1) { fl.q++; fl.picked = null; ctx.render(); return; }
    const n = st(ctx).nb[fl.rule] ||= { n: 0 };
    if (fl.mode === "review") { n.step = fl.wrongs ? 0 : (n.step || 0) + 1; n.due = now() + [1, 7, 21, 60][Math.min(n.step, 3)] * DAY; }
    else { n.added = true; n.step = 0; n.due = now() + 2 * DAY; }
    fl.step = 3; persist(ctx); ctx.render();
  },
  wbFlClose(ctx) {
    const u = ui(ctx); const fl = u.fl; u.fl = null;
    if (u.cur && fl?.slotId != null) { const L = curLesson(ctx); const e = L.ex.find((x) => x.id === u.cur.id);
      slots(e).forEach((s) => { if (u.cur.res[s.id] === "bad" && s.rule === fl.rule) { u.cur.res[s.id] = ""; if (e.type === "build") u.cur.seq[s.id] = []; if (e.type === "order") u.cur.seq.o = []; } }); }
    if (fl?.mode === "review" && dueRules(ctx).length) { actions.wbReview(ctx); return; }
    ctx.render();
  },
  async wbSend(ctx) {
    const { t, api, S } = ctx; const L = curLesson(ctx); const cur = ui(ctx).cur; const e = L.ex.find((x) => x.id === cur.id);
    const text = String(cur.vals.w || "").trim(); if (text.length < 5) { toast(t("wb_write_more"), "bad"); return; }
    const row = await ctx.act(() => api.sendBookWrite({ book: ui(ctx).book, lesson: L.key, ex_id: e.id, text }), t("wb_sent_ok"));
    (S.data.wbWrites ||= []).push(row); lessonState(ctx, L).done[e.id] = { score: 0, max: 0, at: now() }; cur.vals.w = undefined; persist(ctx); ctx.render();
  },
  wbSay(ctx, el) { try { const u = new SpeechSynthesisUtterance(el.dataset.w.replace(/,.*$/, "").replace(/\s–.*$/, "")); u.lang = "de-DE"; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* kein Ton */ } },
  wbLearn(ctx, el) { const v = st(ctx).vocab; const w = el.dataset.w; v[w] = { ...(v[w] || {}), ok: !(v[w] || {}).ok }; persist(ctx); ctx.render(); },
  wbVocab(ctx, el) { const v = st(ctx).vocab; const w = el.dataset.w; v[w] = { ...(v[w] || {}), m: el.value }; persist(ctx); },
  wbCell(ctx, el) {
    const L = curLesson(ctx); const cur = ui(ctx).cur; const e = L.ex.find((x) => x.id === cur.id); const k = el.dataset.k;
    if (!cur.sel) { cur.sel = k; ctx.render(); return; }
    const [y1, x1] = cur.sel.split(",").map(Number), [y2, x2] = k.split(",").map(Number); cur.sel = null; let w = ""; const cells = [];
    if (y1 === y2 && x2 > x1) for (let x = x1; x <= x2; x++) { w += e.grid[y1][x]; cells.push(y1 + "," + x); }
    if (x1 === x2 && y2 > y1) for (let y = y1; y <= y2; y++) { w += e.grid[y][x1]; cells.push(y + "," + x1); }
    if (e.answers.includes(w) && !cur.found.some((f) => f.w === w)) cur.found.push({ w, cells });
    ctx.render();
  },
  wbHintWord(ctx) {
    const L = curLesson(ctx); const cur = ui(ctx).cur; const e = L.ex.find((x) => x.id === cur.id); const w = e.answers.find((a) => !cur.found.some((f) => f.w === a)); if (!w) return; const g = e.grid;
    for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) {
      if (g[y].slice(x, x + w.length) === w) { cur.found.push({ w, cells: [...w].map((_, i) => y + "," + (x + i)) }); ctx.render(); return; }
      let s = ""; for (let i = 0; i < w.length && y + i < g.length; i++) s += g[y + i][x];
      if (s === w) { cur.found.push({ w, cells: [...w].map((_, i) => (y + i) + "," + x) }); ctx.render(); return; }
    }
  },
  async wbRec(ctx) {
    const cur = ui(ctx).cur;
    if (cur.recOn && mr) { mr.stop(); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true }); const ch = []; mr = new MediaRecorder(s);
      mr.ondataavailable = (e) => ch.push(e.data); mr.onstop = () => { s.getTracks().forEach((x) => x.stop()); cur.recUrl = URL.createObjectURL(new Blob(ch)); cur.recOn = false; ctx.render(); };
      mr.start(); cur.recOn = true; ctx.render();
    } catch (e) { toast(ctx.t("wb_mic"), "bad"); }
  },
};
