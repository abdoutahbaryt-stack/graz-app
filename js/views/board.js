// „Bestenliste der Woche" (Teil von Lernen): Podest, Tabs Erwachsene / Kinder / meine Gruppe,
// eigener Platz, Frage „Name zeigen oder verstecken?" und für das Personal die Instagram-Story des Gewinners.
// Story nur, wenn der Gewinner (bei Kindern die Eltern) dem Veröffentlichen zugestimmt hat.
import { esc, icon, avatar, toast } from "../ui.js";
import { isAv, avSvg, parseAv } from "../avatar-art.js";

const R = (f) => `assets/learn/rang/${f}.webp`;
const clean = (n) => String(n || "").replace(/\(.*?\)/g, "").trim();
// Versteckte Namen sieht nur die Person selbst und das Personal
export function boardName(ctx, r) {
  if (r.user_id === ctx.S.me.id || !r.private || ctx.isStaff()) return clean(r.display_name || ctx.name(r.user_id));
  return ctx.t("lb_hidden");
}
const av = (ctx, r, size) => r.private && r.user_id !== ctx.S.me.id && !ctx.isStaff() && !isAv(r.avatar_url)
  ? `<span class="avatar lb-anon" style="--s:${size}px">?</span>`
  : avatar(clean(r.display_name), "student", size, r.private && !isAv(r.avatar_url) && r.user_id !== ctx.S.me.id ? null : r.avatar_url);

function untilMonday() {
  const n = new Date(); const m = new Date(n); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() + ((8 - m.getDay()) % 7 || 7));
  const h = Math.max(0, Math.floor((m - n) / 36e5)); return { d: Math.floor(h / 24), h: h % 24 };
}
function rowsFor(ctx, tab) {
  const { S } = ctx; const lb = (S.data.leaderboard || []).filter((r) => r.xp > 0);
  if (tab === "kids") return lb.filter((r) => r.kid);
  if (tab === "group") { const mine = new Set(S.myCourses || []); return lb.filter((r) => r.user_id === S.me.id || (r.courses || []).some((c) => mine.has(c))); }
  return lb.filter((r) => !r.kid);
}
const defTab = (ctx) => ctx.S.data.progress?.kid ? "kids" : "adults";

export function boardHtml(ctx) {
  const { t, S, isStaff } = ctx; const tab = S.ui.lbTab || defTab(ctx);
  const rows = rowsFor(ctx, tab); const prog = S.data.progress || {};
  const meIdx = rows.findIndex((r) => r.user_id === S.me.id); const me = rows[meIdx];
  const left = untilMonday();
  const pod = [rows[1], rows[0], rows[2]];
  const ask = !isStaff() && prog.lb_private == null;
  const nm = (r) => esc(boardName(ctx, r));
  const goal = me && meIdx > 0 ? rows[meIdx - 1] : null;
  return `<div class="page learn lb">
    <button class="link-btn" data-act="lbBack">${icon("back", 16, "flip")} ${esc(t("ln_back"))}</button>
    <div class="lb-top">
      <div class="lb-hd"><span class="lb-ic"><img src="${R("trophy")}" alt=""></span><span class="grow"><h1>${esc(t("lb_title"))}</h1><small>${esc(t("lb_sub"))}</small></span>
        <span class="lb-timer">${esc(t("lb_ends"))}<b dir="ltr">${left.d}d ${left.h}h</b></span></div>
      <div class="lb-tabs" role="tablist">${[["adults", "lb_adults"], ["kids", "lb_kids"], ["group", "lb_group"]].map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? "on" : ""}" data-act="lbTab" data-k="${k}">${esc(t(l))}</button>`).join("")}</div>
    </div>
    ${rows.length ? `<div class="lb-pod">${pod.map((r, i) => r ? `<div class="lb-p p${[2, 1, 3][i]}">
        <span class="lb-av">${[2, 1, 3][i] === 1 ? `<img class="lb-crown" src="${R("crown")}" alt="">` : ""}${av(ctx, r, [2, 1, 3][i] === 1 ? 72 : 56)}</span>
        <b dir="auto">${nm(r)}</b><span class="lb-x" dir="ltr"><img src="${R("xp")}" alt="">${r.xp}</span>
        <span class="lb-blk"><img src="${R("medal" + [2, 1, 3][i])}" alt=""></span></div>` : `<div class="lb-p empty"></div>`).join("")}</div>` : `<p class="card muted">${esc(t("no_leaderboard"))}</p>`}
    ${ask ? `<section class="card lb-ask"><b>${esc(t("lb_ask"))}</b><small class="muted">${esc(t(prog.kid ? "lb_ask_hint_kid" : "lb_ask_hint"))}</small>
      <div class="row wrap"><button class="btn" data-act="lbPrivate" data-v="0">${esc(t("lb_show_name"))}</button><button class="btn ghost" data-act="lbPrivate" data-v="1">${esc(t("lb_hide_name"))}</button></div></section>` : ""}
    ${rows.length > 3 ? `<ol class="lb-list" start="4">${rows.slice(3, 15).map((r, i) => `<li class="${r.user_id === S.me.id ? "me" : ""}"><span class="n">${i + 4}</span>${av(ctx, r, 36)}<b class="grow" dir="auto">${nm(r)}</b>${r.up ? `<span class="lb-up"><img src="${R("up")}" alt="">${r.up}</span>` : ""}<span class="lb-x" dir="ltr"><img src="${R("xp")}" alt="">${r.xp}</span></li>`).join("")}</ol>` : ""}
    ${!isStaff() ? `<section class="lb-me">
      <div class="row"><span class="n">${me ? meIdx + 1 : "–"}</span>${avatar(clean(S.me.display_name), "student", 40, S.me.avatar_url)}<b class="grow">${esc(t("lb_you"))} · <span dir="auto">${esc(clean(S.me.display_name))}</span></b><span class="lb-x" dir="ltr">${me?.xp || 0} XP</span></div>
      ${goal ? `<span class="lb-goal"><i style="width:${Math.min(100, Math.round((me.xp / goal.xp) * 100))}%"></i></span><small><img src="${R("up")}" alt="">${esc(t("lb_to_pass", { x: goal.xp - me.xp + 1, n: boardName(ctx, goal) }))}</small>`
        : me ? `<small><img src="${R("crown")}" alt="">${esc(t("lb_you_first"))}</small>` : `<small>${esc(t("lb_play_first"))}</small>`}
      ${prog.lb_private != null ? `<button class="link-btn small" data-act="lbPrivate" data-v="${prog.lb_private ? 0 : 1}">${esc(t(prog.lb_private ? "lb_now_hidden" : "lb_now_shown"))}</button>` : ""}
    </section>
    <div class="lb-stats"><div><img src="${R("streak")}" alt=""><span><b>${prog.streak || 0}</b><small>${esc(t("lb_streak"))}</small></span></div><div><img src="${R("xp")}" alt=""><span><b>${me?.xp || 0}</b><small>${esc(t("lb_week_xp"))}</small></span></div></div>` : ""}
    ${isStaff() && rows[0] ? `<button class="lb-staff" data-act="lbStory"><span class="lb-ic sm"><img src="${R("camera")}" alt=""></span><span class="grow"><b>${esc(t("lb_story"))}</b><small>${esc(rows[0].insta_ok ? t("lb_story_ok", { n: clean(rows[0].display_name) }) : t(rows[0].kid ? "lb_story_no_kid" : "lb_story_no"))}</small></span></button>` : ""}
  </div>`;
}

// ---------- Story 1080×1920 ----------
const img = (src) => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });
async function svgImg(code) { return img("data:image/svg+xml;charset=utf-8," + encodeURIComponent(avSvg(parseAv(code)).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" '))); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
async function drawStory(ctx, rows) {
  const { t } = ctx; const W = 1080, H = 1920; const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
  try { await document.fonts.load("800 60px 'Readex Pro'"); } catch (e) { /* Standardschrift */ }
  const F = (w, s) => `${w} ${s}px "Readex Pro", "Tajawal", sans-serif`;
  c.fillStyle = "#062a55"; c.fillRect(0, 0, W, H);
  // Zellige: achtzackige Sterne mit Kreis, dazu unten ein rot-weiß-blauer Streifen
  const star = new Path2D("M28 6l6 8h10v10l8 6-8 6v10H34l-6 8-6-8H12V36l-8-6 8-6V14h10z"); const T = 112;
  c.save(); c.strokeStyle = "rgba(255,255,255,.13)"; c.lineWidth = 2;
  for (let y = 0; y < H; y += T) for (let x = 0; x < W; x += T) { c.save(); c.translate(x, y); c.scale(2, 2); c.stroke(star); c.beginPath(); c.arc(28, 30, 7, 0, 7); c.stroke(); c.restore(); }
  c.restore();
  for (let x = 0; x < W; x += 72) { c.fillStyle = "#e30613"; c.fillRect(x, H - 22, 28, 22); c.fillStyle = "#fff"; c.fillRect(x + 28, H - 22, 8, 22); c.fillStyle = "#0b3d7a"; c.fillRect(x + 36, H - 22, 28, 22); c.fillStyle = "#fff"; c.fillRect(x + 64, H - 22, 8, 22); }
  c.textAlign = "center"; c.direction = "rtl";
  const [logo, tro, x1, x2, m2, m3, fl] = await Promise.all([img("assets/logo-wide.jpg"), img(R("trophy")), img(R("xp")), img(R("streak")), img(R("medal2")), img(R("medal3")), img(R("crown"))]);
  const lw = 340, lh = lw * logo.height / logo.width; c.fillStyle = "#fff"; rr(c, (W - lw) / 2 - 24, 120, lw + 48, lh + 30, 30); c.fill(); c.drawImage(logo, (W - lw) / 2, 135, lw, lh);
  const mon = new Date(); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7)); const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
  const d = (x) => `${x.getDate()}.${x.getMonth() + 1}.`;
  c.fillStyle = "#93c5fd"; c.font = F(700, 38); c.direction = "ltr"; c.fillText(`${d(mon)} – ${d(sun)} ${sun.getFullYear()}`, W / 2, 135 + lh + 110); c.direction = "rtl";
  const cy = 820; c.fillStyle = "#e30613"; c.beginPath(); c.arc(W / 2, cy, 236, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(W / 2, cy, 210, 0, 7); c.fill();
  const w = rows[0];
  if (isAv(w.avatar_url)) { const a = await svgImg(w.avatar_url); c.drawImage(a, W / 2 - 190, cy - 190, 380, 380); c.fillStyle = "#fff"; c.beginPath(); c.arc(W / 2, cy - 215, 62, 0, 7); c.fill(); c.drawImage(fl, W / 2 - 46, cy - 261, 92, 92); }
  else { c.fillStyle = "#fff"; c.beginPath(); c.arc(W / 2, cy, 190, 0, 7); c.fill(); c.drawImage(tro, W / 2 - 135, cy - 135, 270, 270); }
  c.fillStyle = "#fde68a"; c.font = F(800, 52); c.fillText(t("lb_title"), W / 2, 1100);
  c.fillStyle = "#fff"; c.font = F(900, 96); c.direction = "ltr"; c.fillText(clean(w.display_name), W / 2, 1220, W - 120);
  const chip = (x, ic, txt) => { c.font = F(800, 44); const tw = c.measureText(txt).width + 130; c.fillStyle = "#fff"; rr(c, x - tw / 2, 1290, tw, 96, 48); c.fill(); c.drawImage(ic, x - tw / 2 + 24, 1306, 64, 64); c.fillStyle = "#062a55"; c.textAlign = "left"; c.fillText(txt, x - tw / 2 + 104, 1355); c.textAlign = "center"; };
  chip(W / 2 - 210, x1, `${w.xp} XP`); chip(W / 2 + 210, x2, `${w.streak || 1}`);
  [[rows[1], m2, W / 2 - 230], [rows[2], m3, W / 2 + 230]].forEach(([r, m, x]) => { if (!r) return; c.fillStyle = "rgba(255,255,255,.1)"; rr(c, x - 200, 1450, 400, 100, 30); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(x - 150, 1500, 38, 0, 7); c.fill(); c.drawImage(m, x - 180, 1470, 60, 60); c.fillStyle = "#fff"; c.font = F(700, 38); c.textAlign = "left"; c.fillText(r.insta_ok ? clean(r.display_name).split(" ")[0] : "★", x - 100, 1515, 280); c.textAlign = "center"; });
  c.direction = "rtl"; c.fillStyle = "#e30613"; rr(c, 70, 1640, W - 140, 180, 50); c.fill();
  c.fillStyle = "#fff"; c.font = F(800, 46); c.fillText(t("lb_story_cta"), W / 2, 1725, W - 200); c.font = F(500, 34); c.fillText("Graz Language Center · Dakhla", W / 2, 1785);
  return cv;
}

export const boardActions = {
  lbBack(ctx) { ctx.S.ui.board = false; window.scrollTo(0, 0); ctx.render(); },
  lbTab(ctx, el) { ctx.S.ui.lbTab = el.dataset.k; ctx.render(); },
  async lbPrivate(ctx, el) {
    const v = el.dataset.v === "1";
    await ctx.act(() => ctx.api.saveBoardPrefs({ lb_private: v }), ctx.t("saved"));
    ctx.S.data.progress = { ...(ctx.S.data.progress || {}), lb_private: v };
    ctx.load("leaderboard", () => ctx.api.leaderboard());
  },
  async lbStory(ctx) {
    const rows = rowsFor(ctx, ctx.S.ui.lbTab || defTab(ctx));
    if (!rows[0]?.insta_ok) { toast(ctx.t(rows[0]?.kid ? "lb_story_no_kid" : "lb_story_no"), "bad"); return; }
    try {
      const cv = await drawStory(ctx, rows);
      const a = document.createElement("a"); a.download = "graz-champion.png"; a.href = cv.toDataURL("image/png"); a.click();
      toast(ctx.t("saved"));
    } catch (e) { toast(ctx.t("err_generic"), "bad"); }
  },
};
