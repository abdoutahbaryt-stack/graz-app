// Feed wie bei Instagram: Beiträge, Fotos, Likes, Kommentare, Elternbriefe mit Bestätigung
import { esc, icon, avatar, rolePill, relTime, toast, compressImage } from "../ui.js";

const KIND = { post: ["", "kind_post"], letter: ["gold", "kind_letter"], cancel: ["red", "kind_cancel"] };

import { banner as placementBanner, loadMine } from "./placement.js";
export function enter(ctx) { ctx.load("posts", () => ctx.api.posts()); if (["student", "parent"].includes(ctx.S.me?.role)) loadMine(ctx); }

function stories(ctx) {
  const { t } = ctx;
  const items = [["plan", "calendar", "navy", t("timetable")], ["homework", "book", "green", t("homework")], ["events", "star", "red", t("events")], ["learn", "learn", "gold", t("learn")], ["contact", "phone", "navy", t("contact")]];
  const shown = ctx.S.me.role === "reception" ? items.filter(([k]) => k === "contact") : items;
  return `<div class="stories" role="list">${shown.map(([k, ic, c, label]) => `<button type="button" class="story" role="listitem" data-act="story" data-k="${k}"><span class="ring"><span class="bubble ${c}">${icon(ic, 26)}</span></span><span>${esc(label)}</span></button>`).join("")}</div>`;
}

function composer(ctx) {
  const { t, S, visibleCourses } = ctx; const prev = S.ui.postPreview;
  return `
  <form class="card composer" data-form="post">
    <div class="row spread"><h2>${esc(t("new_post"))}</h2><button type="button" class="icon-btn" data-act="closeComposer" aria-label="${esc(t("cancel"))}">${icon("close")}</button></div>
    <div class="grid2">
      <label for="np-kind">${esc(t("kind"))}<select id="np-kind" data-p data-change="kind"><option value="post">${esc(t("kind_post"))}</option><option value="letter" ${S.ui.composeKind === "letter" ? "selected" : ""}>${esc(t("kind_letter"))}</option><option value="cancel">${esc(t("kind_cancel"))}</option></select></label>
      <label for="np-course">${esc(t("for"))}<select id="np-course" data-p><option value="">${esc(t("all_courses"))}</option>${visibleCourses().map((c) => `<option value="${esc(c.id)}" ${S.ui.composeCourse === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
    </div>
    <label for="np-title">${esc(t("title_opt"))}<input id="np-title" data-p maxlength="140"></label>
    <label for="np-body">${esc(t("text"))}<textarea id="np-body" data-p maxlength="4000" rows="4" required></textarea></label>
    ${prev ? `<div class="preview"><img src="${esc(prev)}" alt=""><button type="button" class="icon-btn" data-act="clearImg" aria-label="${esc(t("remove"))}">${icon("close")}</button></div>` : `
    <label class="file-btn" for="np-file">${icon("image")} ${esc(t("add_photo"))}<input id="np-file" type="file" accept="image/*" data-change="pickImg" hidden></label>`}
    <label class="inline" for="np-ack"><input type="checkbox" id="np-ack" data-p ${S.ui.ackDefault ? "checked" : ""}> ${esc(t("ask_ack"))}</label>
    <button class="btn red big" type="submit">${esc(t("publish"))}</button>
  </form>`;
}

function postCard(ctx, p) {
  const { t, S, name, roleOf, courseName, isStaff, isAdmin } = ctx;
  const [kc, kk] = KIND[p.kind] || KIND.post;
  const open = S.ui.openComments?.[p.id];
  const comments = open ? p.comments : p.comments.slice(-2);
  const canDel = isAdmin() || (isStaff() && p.author_id === S.me.id);
  const acks = S.ui.acks?.[p.id];
  return `
  <article class="post ${p.kind}">
    <header class="post-head">
      ${avatar(name(p.author_id), roleOf(p.author_id), 40, ctx.pic(p.author_id))}
      <div class="ph-who"><b>${esc(name(p.author_id))}</b><small>${esc(courseName(p.course_id))} · ${esc(relTime(p.created_at))}</small></div>
      ${canDel ? `<button class="icon-btn subtle" data-act="delPost" data-id="${esc(p.id)}" aria-label="${esc(t("delete"))}">${icon(S.ui.armed === "p" + p.id ? "check" : "trash", 20)}</button>` : ""}
    </header>
    ${p.kind !== "post" ? `<div class="kind-band ${kc}">${icon(p.kind === "letter" ? "letter" : "calendar", 18)} ${esc(t(kk))}</div>` : ""}
    ${p.image_url ? `<div class="post-img" data-act="dblLike" data-id="${esc(p.id)}"><img src="${esc(p.image_url)}" alt="" loading="lazy"><span class="big-heart ${S.ui.pop === p.id ? "pop" : ""}">${icon("heart", 96)}</span></div>` : ""}
    <div class="post-actions">
      <button class="icon-btn like ${p.liked ? "on" : ""}" data-act="like" data-id="${esc(p.id)}" aria-pressed="${p.liked}" aria-label="${esc(t("like"))}">${icon("heart", 26)}</button>
      <button class="icon-btn" data-act="focusComment" data-id="${esc(p.id)}" aria-label="${esc(t("comment"))}">${icon("comment", 25)}</button>
      <span class="spacer"></span>
      ${p.likes ? `<b class="likes">${p.likes} ${esc(t("likes"))}</b>` : ""}
    </div>
    <div class="post-body">
      ${p.title ? `<h3>${esc(p.title)}</h3>` : ""}
      <p>${esc(p.body)}</p>
    </div>
    ${p.needs_ack ? (isStaff()
      ? `<div class="ack-row"><button class="chip" data-act="ackList" data-id="${esc(p.id)}">${icon("check", 16)} ${p.ack_count} ${esc(t("confirmations"))}</button>${acks ? `<div class="ack-names">${acks.length ? acks.map((a) => `<span class="pill outline">${esc(a.display_name || "–")}</span>`).join("") : esc(t("none_yet"))}</div>` : ""}</div>`
      : p.acked ? `<div class="ack-row"><span class="pill green">${icon("check", 14)} ${esc(t("confirmed"))}</span></div>`
        : `<div class="ack-row"><button class="btn red" data-act="ack" data-id="${esc(p.id)}">${esc(t("confirm_read"))}</button></div>`) : ""}
    <div class="comments">
      ${p.comments.length > 2 && !open ? `<button class="link-btn muted" data-act="openComments" data-id="${esc(p.id)}">${esc(t("all_comments", { n: p.comments.length }))}</button>` : ""}
      ${comments.map((c) => `<div class="comment"><b>${esc(name(c.user_id))}</b> <span>${esc(c.body)}</span>${c.user_id === S.me.id || isStaff() ? `<button class="x" data-act="delComment" data-id="${esc(c.id)}" aria-label="${esc(t("delete"))}">${icon("close", 14)}</button>` : ""}</div>`).join("")}
      <form class="comment-form" data-form="comment" data-id="${esc(p.id)}">
        <input id="cm-${esc(p.id)}" data-p maxlength="1000" placeholder="${esc(t("add_comment"))}" aria-label="${esc(t("add_comment"))}">
        <button class="link-btn" type="submit">${esc(t("post_it"))}</button>
      </form>
    </div>
  </article>`;
}

export function html(ctx) {
  const { t, S, isStaff, ensureNames } = ctx;
  const posts = S.data.posts;
  if (posts) ensureNames(posts.flatMap((p) => [p.author_id, ...p.comments.map((c) => c.user_id)]));
  return `
  <div class="feed">
    ${placementBanner(ctx)}
    ${stories(ctx)}
    ${S.ui.contact ? `<div class="card contact"><div class="row spread"><h3>${esc(t("contact"))}</h3><button class="icon-btn" data-act="story" data-k="contact">${icon("close")}</button></div>${ctx.CONFIG.CONTACT_PHONES.map((p) => `<div class="row">${icon("phone", 18)} <b dir="ltr" class="select">${esc(p)}</b></div>`).join("")}<p class="muted">${esc(ctx.CONFIG.SCHOOL_NAME)} · ${esc(ctx.CONFIG.SCHOOL_CITY)}</p></div>` : ""}
    ${isStaff() && S.ui.composer ? composer(ctx) : ""}
    ${isStaff() && !S.ui.composer ? `<button class="new-post-bar" data-act="compose">${icon("plus", 20)} ${esc(t("new_post_prompt"))}</button>` : ""}
    ${!posts ? `<div class="skeleton post"></div><div class="skeleton post"></div>` :
      posts.length ? posts.map((p) => postCard(ctx, p)).join("") :
        `<div class="empty">${icon("image", 40)}<p>${esc(t("no_posts"))}</p>${isStaff() ? `<p class="muted">${esc(t("no_posts_staff"))}</p>` : ""}</div>`}
  </div>`;
}

export const actions = {
  story(ctx, el) {
    const k = el.dataset.k;
    if (k === "learn") return ctx.go("learn");
    if (k === "contact") { ctx.S.ui.contact = !ctx.S.ui.contact; return ctx.render(); }
    ctx.S.ui.schoolTab = k; ctx.go("school");
  },
  closeComposer(ctx) { Object.assign(ctx.S.ui, { composeKind: null, composeCourse: null, ackDefault: false }); ctx.S.ui.composer = false; ctx.S.ui.postFile = null; ctx.S.ui.postPreview = null; ctx.render(); },
  kind(ctx, el) { ctx.S.ui.ackDefault = el.value === "letter"; const cb = document.getElementById("np-ack"); if (cb) cb.checked = el.value === "letter"; },
  async pickImg(ctx, el) {
    let f = el.files && el.files[0]; if (!f) return;
    f = await compressImage(f);
    if (f.size > 8 * 1024 * 1024) { toast(ctx.t("err_file_big"), "bad"); return; }
    ctx.S.ui.postFile = f; ctx.S.ui.postPreview = URL.createObjectURL(f); ctx.render();
  },
  clearImg(ctx) { ctx.S.ui.postFile = null; ctx.S.ui.postPreview = null; ctx.render(); },
  async post(ctx, f) {
    const v = (id) => f.querySelector("#" + id)?.value.trim() || "";
    const body = v("np-body"); if (!body) { toast(ctx.t("err_required"), "bad"); return; }
    await ctx.act(() => ctx.api.createPost({ kind: v("np-kind") || "post", course_id: v("np-course") || null, title: v("np-title"), body, needs_ack: f.querySelector("#np-ack").checked, file: ctx.S.ui.postFile }), ctx.t("published"));
    Object.assign(ctx.S.ui, { composeKind: null, composeCourse: null, ackDefault: false });
    ["np-title", "np-body"].forEach((id) => (f.querySelector("#" + id).value = ""));
    ctx.S.ui.composer = false; ctx.S.ui.postFile = null; ctx.S.ui.postPreview = null;
    enter(ctx);
  },
  async like(ctx, el) {
    const p = ctx.S.data.posts.find((x) => x.id === el.dataset.id); if (!p) return;
    p.liked = !p.liked; p.likes += p.liked ? 1 : -1; ctx.render();
    try { await ctx.api.toggleLike(p.id, p.liked); } catch (e) { p.liked = !p.liked; p.likes += p.liked ? 1 : -1; ctx.render(); toast(ctx.t("err_generic"), "bad"); }
  },
  async dblLike(ctx, el, e) {
    const now = Date.now(); const last = ctx.S.ui.lastTap || {};
    ctx.S.ui.lastTap = { id: el.dataset.id, at: now };
    if (last.id !== el.dataset.id || now - last.at > 350) return;
    const p = ctx.S.data.posts.find((x) => x.id === el.dataset.id); if (!p) return;
    ctx.S.ui.pop = p.id; setTimeout(() => { ctx.S.ui.pop = null; ctx.render(); }, 700);
    if (!p.liked) await actions.like(ctx, el); else ctx.render();
  },
  focusComment(ctx, el) { document.getElementById("cm-" + el.dataset.id)?.focus(); },
  openComments(ctx, el) { ctx.S.ui.openComments = { ...(ctx.S.ui.openComments || {}), [el.dataset.id]: true }; ctx.render(); },
  async comment(ctx, f) {
    const input = f.querySelector("input"); const body = input.value.trim(); if (!body) return;
    input.value = "";
    try { await ctx.act(() => ctx.api.addComment(f.dataset.id, body)); } catch (e) { input.value = body; return; }
    enter(ctx);
  },
  async delComment(ctx, el) { await ctx.act(() => ctx.api.deleteComment(el.dataset.id)); enter(ctx); },
  async ack(ctx, el) {
    await ctx.act(() => ctx.api.ack(el.dataset.id), ctx.t("confirmed"));
    const p = ctx.S.data.posts.find((x) => x.id === el.dataset.id); if (p) p.acked = true; ctx.render();
  },
  async ackList(ctx, el) {
    const id = el.dataset.id; ctx.S.ui.acks = ctx.S.ui.acks || {};
    if (ctx.S.ui.acks[id]) { delete ctx.S.ui.acks[id]; return ctx.render(); }
    ctx.S.ui.acks[id] = await ctx.act(() => ctx.api.ackList(id)); ctx.render();
  },
  async delPost(ctx, el) {
    const key = "p" + el.dataset.id;
    if (ctx.S.ui.armed !== key) { ctx.S.ui.armed = key; toast(ctx.t("tap_again_delete")); setTimeout(() => { if (ctx.S.ui.armed === key) { ctx.S.ui.armed = null; ctx.render(); } }, 3500); return ctx.render(); }
    ctx.S.ui.armed = null;
    const p = ctx.S.data.posts.find((x) => x.id === el.dataset.id);
    await ctx.act(() => ctx.api.deletePost(p), ctx.t("deleted")); enter(ctx);
  },
};
