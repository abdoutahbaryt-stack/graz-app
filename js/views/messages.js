// Nachrichten wie bei Instagram: private Chats, Lehrerzimmer, Anhänge
import { esc, icon, avatar, rolePill, relTime, fmtDateTime, toast, compressImage } from "../ui.js";

export function enter(ctx) {
  const { S, api } = ctx;
  ctx.load("convs", () => api.conversations()).then((cs) => { if (cs) { S.unread = cs.reduce((s, c) => s + (c.unread || 0), 0); ctx.ensureNames(cs.map((c) => c.other_id)); ctx.render(); } });
  if (S.ui.conv) openConv(ctx, S.ui.conv);
  else if ((S.ui.msgTab || "overview") === "overview") loadOverview(ctx);
}
// Übersicht: die neuesten Nachrichten aus allen Unterhaltungen auf einen Blick
async function loadOverview(ctx) {
  const { S, api } = ctx;
  const msgs = await ctx.load("recent", () => api.recentMessages());
  if (!msgs) return;
  ctx.ensureNames(msgs.map((m) => m.sender_id));
  const convs = S.data.convs || await api.conversations().catch(() => []);
  S.ui.ovUnread = Object.fromEntries((convs || []).filter((c) => c.unread).map((c) => [c.id, c.unread]));
  // Als gelesen gilt nur, was in der Übersicht wirklich vollständig zu sehen ist
  await Promise.all((convs || []).filter((c) => c.unread && c.unread <= 3 && msgs.filter((m) => m.conversation_id === c.id && m.sender_id !== S.me.id).length >= c.unread).map((c) => api.markRead(c.id).catch(() => {})));
  ctx.refreshUnread(); ctx.render();
}
async function openConv(ctx, id) {
  const { S, api } = ctx; S.ui.conv = id;
  const msgs = await ctx.load("msgs_" + id, () => api.messages(id));
  if (msgs) ctx.ensureNames(msgs.map((m) => m.sender_id));
  await api.markRead(id).catch(() => {}); ctx.refreshUnread();
}
export function onIncoming(ctx, m) { if (ctx.S.ui.conv === m.conversation_id) openConv(ctx, m.conversation_id); else loadOverview(ctx); }

function convTitle(ctx, c) { return c.kind === "staffroom" ? ctx.t("staffroom") : c.kind === "course" ? ctx.courseName(c.course_id) : ctx.name(c.other_id); }
function courseRows(ctx) {
  const { t, S } = ctx; const convs = S.data.convs || [];
  const cs = ctx.visibleCourses(); if (!cs.length) return "";
  return `<div class="conv-list">${cs.map((c) => { const cv = convs.find((x) => x.kind === "course" && x.course_id === c.id);
    return `<button class="conv-row ${cv?.unread ? "unread" : ""}" data-act="openCourse" data-course="${esc(c.id)}"><span class="avatar group" style="--s:52px">${icon("school", 24)}</span><span class="grow"><b>${esc(c.name)}</b><small>${esc(cv?.last_body || t("course_chat_hint"))}</small></span>${cv?.unread ? `<i class="nb">${cv.unread}</i>` : ""}</button>`; }).join("")}</div>`;
}

function list(ctx) {
  const { t, S, isStaff, roleOf } = ctx; const convs = S.data.convs;
  const tab = S.ui.msgTab || "overview";
  let items = (convs || []).filter((c) => c.kind === "direct");
  if (tab === "family") items = items.filter((c) => ["parent", "student"].includes(roleOf(c.other_id)));
  if (tab === "colleagues") items = items.filter((c) => ["admin", "teacher"].includes(roleOf(c.other_id)));
  const staffroom = (convs || []).find((c) => c.kind === "staffroom");
  return `
  <div class="page">
    <div class="row spread"><h1 class="page-title">${esc(t("messages"))}</h1><button class="btn" data-act="newChat">${icon("edit", 18)} ${esc(t("new_message"))}</button></div>
    ${isStaff() ? `<div class="seg">${[["overview", "chat", "overview_tab"], ["family", "users", "msg_family"], ["courses", "school", "course_chats"], ["staffroom", "book", "staffroom"], ["colleagues", "user", "colleagues"]].map(([k, ic, l]) => `<button class="${tab === k ? "on" : ""}" data-act="msgTab" data-k="${k}">${icon(ic, 18)}<span>${esc(t(l))}</span>${k === "staffroom" && staffroom?.unread ? `<i class="nb">${staffroom.unread}</i>` : ""}</button>`).join("")}</div>` : `<div class="seg">${[["overview", "chat", "overview_tab"], ["all", "users", "chats_tab"]].map(([k, ic, l]) => `<button class="${tab === k ? "on" : ""}" data-act="msgTab" data-k="${k}">${icon(ic, 18)}<span>${esc(t(l))}</span></button>`).join("")}</div><p class="muted small">${icon("lock", 14)} ${esc(t("private_hint"))}</p>`}
    ${S.ui.newChat ? picker(ctx) : ""}
    ${tab === "overview" ? overview(ctx) : ""}
    ${tab === "all" ? `<h3 class="sub">${esc(t("course_chats"))}</h3>${courseRows(ctx)}<h3 class="sub">${esc(t("private_chats"))}</h3>` : ""}
    ${tab === "overview" ? "" : tab === "courses" ? courseRows(ctx) || `<div class="empty"><p>${esc(t("no_courses"))}</p></div>` : tab === "staffroom" ? `
      <button class="conv-row staffroom" data-act="open" data-id="${esc(ctx.api.STAFFROOM)}">
        <span class="avatar group" style="--s:52px">${icon("users", 26)}</span>
        <span class="grow"><b>${esc(t("staffroom"))}</b><small>${esc(staffroom?.last_body || t("staffroom_hint"))}</small></span>
        ${staffroom?.unread ? `<i class="nb">${staffroom.unread}</i>` : ""}
      </button>` :
      !convs ? `<div class="skeleton row-sk"></div><div class="skeleton row-sk"></div>` : items.length ? `<div class="conv-list">${items.map((c) => `
      <button class="conv-row ${c.unread ? "unread" : ""}" data-act="open" data-id="${esc(c.id)}">
        ${avatar(ctx.name(c.other_id), roleOf(c.other_id), 52, ctx.pic(c.other_id))}
        <span class="grow"><span class="row"><b>${esc(ctx.name(c.other_id))}</b>${rolePill(roleOf(c.other_id))}</span><small>${esc(c.last_body || t("no_messages_yet"))} · ${esc(relTime(c.last_message_at))}</small></span>
        ${c.unread ? `<i class="nb">${c.unread}</i>` : ""}
      </button>`).join("")}</div>` : `<div class="empty">${icon("chat", 40)}<p>${esc(t("no_convs"))}</p></div>`}
  </div>`;
}

function overview(ctx) {
  const { t, S, roleOf, name } = ctx; const msgs = S.data.recent; const convs = S.data.convs || [];
  if (!msgs) return `<div class="skeleton row-sk"></div><div class="skeleton row-sk"></div>`;
  if (!msgs.length) return `<div class="empty">${icon("chat", 40)}<p>${esc(t("no_convs"))}</p></div>`;
  const groups = []; const seen = {};
  msgs.forEach((m) => { if (!seen[m.conversation_id]) { seen[m.conversation_id] = []; groups.push(m.conversation_id); } if (seen[m.conversation_id].length < 3) seen[m.conversation_id].push(m); });
  const unread = S.ui.ovUnread || {};
  return `<p class="muted small">${esc(t("ov_hint"))}</p><div class="ov-list">${groups.slice(0, 40).map((cid) => {
    const c = convs.find((x) => x.id === cid) || { id: cid, kind: cid === ctx.api.STAFFROOM ? "staffroom" : "direct" };
    const group = c.kind !== "direct"; const items = seen[cid].slice().reverse();
    return `<section class="ov-card ${unread[cid] ? "unread" : ""}">
      <header class="ov-head">
        ${group ? `<span class="avatar group" style="--s:38px">${icon(c.kind === "course" ? "school" : "users", 18)}</span>` : avatar(name(c.other_id), roleOf(c.other_id), 38, ctx.pic(c.other_id))}
        <div class="grow"><b>${esc(convTitle(ctx, c))}</b>${unread[cid] ? ` <span class="pill red">${unread[cid]} ${esc(t("new_short"))}</span>` : ""}</div>
        <button class="link-btn" data-act="open" data-id="${esc(cid)}">${esc(t("open_chat"))} →</button>
      </header>
      <div class="ov-msgs">${items.map((m) => `<div class="ov-msg ${m.sender_id === S.me.id ? "mine" : ""}"><small><b>${esc(m.sender_id === S.me.id ? t("you") : name(m.sender_id))}</b> · ${esc(relTime(m.created_at))}</small><p>${m.attachment_name ? `${icon("clip", 14)} ${esc(m.attachment_name)} ` : ""}${esc(m.body || "")}</p></div>`).join("")}</div>
      <form class="ov-reply" data-form="quickReply" data-id="${esc(cid)}"><input id="qr-${esc(cid)}" data-p maxlength="2000" placeholder="${esc(t("reply_ph"))}" autocomplete="off" aria-label="${esc(t("reply_ph"))}"><button class="send-btn" type="submit" aria-label="${esc(t("send"))}">${icon("send", 18)}</button></form>
    </section>`; }).join("")}</div>`;
}

function picker(ctx) {
  const { t, S } = ctx; const cs = S.data.contacts; const q = (S.ui.pickQ || "").toLowerCase();
  const list = (cs || []).filter((c) => !q || c.display_name.toLowerCase().includes(q));
  return `<div class="card picker">
    <div class="row spread"><h3>${esc(t("choose_person"))}</h3><button class="icon-btn" data-act="newChat">${icon("close")}</button></div>
    <input id="pick-q" data-p placeholder="${esc(t("search"))}" data-input="pickQ" autocomplete="off">
    ${!cs ? `<div class="skeleton row-sk"></div>` : list.length ? `<div class="conv-list">${list.slice(0, 50).map((c) => `<button class="conv-row" data-act="startChat" data-id="${esc(c.id)}">${avatar(c.display_name, c.role, 40, c.avatar_url)}<span class="grow"><b>${esc(c.display_name)}</b></span>${rolePill(c.role)}</button>`).join("")}</div>` : `<p class="muted">${esc(t("no_contacts"))}</p>`}
  </div>`;
}

function chat(ctx) {
  const { t, S, roleOf } = ctx; const id = S.ui.conv;
  const c = (S.data.convs || []).find((x) => x.id === id) || { id, kind: id === ctx.api.STAFFROOM ? "staffroom" : "direct" };
  const msgs = S.data["msgs_" + id]; const group = c.kind === "staffroom" || c.kind === "course";
  let lastDay = "";
  const att = S.ui.att;
  return `
  <div class="chat">
    <header class="chat-head">
      <button class="icon-btn" data-act="closeConv" aria-label="${esc(t("back"))}">${icon("back", 24, "flip")}</button>
      ${group ? `<span class="avatar group" style="--s:40px">${icon(c.kind === "course" ? "school" : "users", 20)}</span>` : avatar(ctx.name(c.other_id), roleOf(c.other_id), 40, ctx.pic(c.other_id))}
      <div class="grow"><b>${esc(convTitle(ctx, c))}</b><small>${esc(c.kind === "staffroom" ? t("staffroom_hint") : c.kind === "course" ? t("course_chat_hint") : t("private_short"))}</small></div>
    </header>
    <div class="bubbles" data-scroll="chat">
      ${!msgs ? `<div class="skeleton row-sk"></div>` : msgs.length ? msgs.map((m) => {
        const mine = m.sender_id === S.me.id; const d = new Date(m.created_at).toDateString();
        const sep = d !== lastDay ? `<div class="day-sep">${esc(new Date(m.created_at).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }))}</div>` : ""; lastDay = d;
        const isImg = m.attachment_url && /^image\//.test(m.attachment_type || "");
        return `${sep}<div class="msg ${mine ? "mine" : ""}">
          ${!mine && group ? `<small class="sender">${esc(ctx.name(m.sender_id))}</small>` : ""}
          ${isImg ? `<a href="${esc(m.attachment_url)}" target="_blank" rel="noopener"><img src="${esc(m.attachment_url)}" alt="${esc(m.attachment_name || "")}" loading="lazy"></a>` : m.attachment_url ? `<a class="file" href="${esc(m.attachment_url)}" target="_blank" rel="noopener">${icon("clip", 18)} ${esc(m.attachment_name || t("file"))}</a>` : ""}
          ${m.body ? `<p>${esc(m.body)}</p>` : ""}
          <time>${esc(fmtDateTime(m.created_at))}${mine || (group && ctx.isStaff()) ? ` <button class="x msg-del" data-act="delMsg" data-id="${esc(m.id)}" aria-label="${esc(t("delete"))}">${icon(S.ui.armed === "m" + m.id ? "check" : "trash", 12)}</button>` : ""}</time>
        </div>`; }).join("") : `<div class="empty small"><p>${esc(t("say_hello"))}</p></div>`}
    </div>
    ${att ? `<div class="att-chip">${icon("clip", 16)} <span>${esc(att.name)}</span><button class="x" data-act="clearAtt" aria-label="${esc(t("remove"))}">${icon("close", 14)}</button></div>` : ""}
    <form class="chat-form" data-form="send">
      <label class="icon-btn" for="att-file" aria-label="${esc(t("attach"))}">${icon("clip", 22)}<input id="att-file" type="file" accept="image/*,application/pdf" data-change="attach" hidden></label>
      <input id="msg-text" data-p maxlength="4000" placeholder="${esc(t("message_ph"))}" autocomplete="off" aria-label="${esc(t("message_ph"))}">
      <button class="send-btn" type="submit" aria-label="${esc(t("send"))}">${icon("send", 20)}</button>
    </form>
  </div>`;
}

export function html(ctx) { return ctx.S.ui.conv ? chat(ctx) : list(ctx); }

export const actions = {
  msgTab(ctx, el) { ctx.S.ui.msgTab = el.dataset.k; if (el.dataset.k === "overview") loadOverview(ctx); ctx.render(); },
  async quickReply(ctx, f) {
    const input = f.querySelector("input"); const body = input.value.trim(); if (!body) return;
    input.value = ""; try { await ctx.act(() => ctx.api.sendMessage(f.dataset.id, body), ctx.t("sent")); } catch (e) { input.value = body; return; } loadOverview(ctx);
  },
  async openCourse(ctx, el) {
    const id = await ctx.act(() => ctx.api.courseChat(el.dataset.course));
    ctx.S.ui.att = null; await ctx.load("convs", () => ctx.api.conversations()); await openConv(ctx, id);
  },
  async delMsg(ctx, el) {
    const key = "m" + el.dataset.id;
    if (ctx.S.ui.armed !== key) { ctx.S.ui.armed = key; toast(ctx.t("tap_again_delete")); setTimeout(() => { if (ctx.S.ui.armed === key) { ctx.S.ui.armed = null; ctx.render(); } }, 3500); return ctx.render(); }
    ctx.S.ui.armed = null; await ctx.act(() => ctx.api.deleteMessage(el.dataset.id), ctx.t("deleted")); await openConv(ctx, ctx.S.ui.conv);
  },
  async open(ctx, el) { ctx.S.ui.att = null; await openConv(ctx, el.dataset.id); },
  closeConv(ctx) { ctx.S.ui.conv = null; ctx.S.ui.att = null; enter(ctx); },
  newChat(ctx) { ctx.S.ui.newChat = !ctx.S.ui.newChat; if (ctx.S.ui.newChat) ctx.load("contacts", () => ctx.api.contacts()); else ctx.render(); },
  pickQ(ctx, el) { ctx.S.ui.pickQ = el.value; ctx.render(); },
  async startChat(ctx, el) {
    const id = await ctx.act(() => ctx.api.startDirect(el.dataset.id));
    ctx.S.ui.newChat = false; ctx.S.names[el.dataset.id] = (ctx.S.data.contacts || []).find((c) => c.id === el.dataset.id) || ctx.S.names[el.dataset.id];
    await ctx.load("convs", () => ctx.api.conversations()); await openConv(ctx, id);
  },
  async attach(ctx, el) {
    let f = el.files && el.files[0]; if (!f) return;
    f = await compressImage(f);
    if (f.size > 10 * 1024 * 1024) { toast(ctx.t("err_file_big"), "bad"); return; }
    ctx.S.ui.att = f; ctx.render();
  },
  clearAtt(ctx) { ctx.S.ui.att = null; ctx.render(); },
  async send(ctx, f) {
    const input = f.querySelector("#msg-text"); const body = input.value.trim(); const file = ctx.S.ui.att;
    if (!body && !file) return;
    input.value = ""; ctx.S.ui.att = null;
    try { await ctx.act(() => ctx.api.sendMessage(ctx.S.ui.conv, body, file)); } catch (e) { const again = document.getElementById("msg-text"); if (again) again.value = body; ctx.S.ui.att = file; ctx.render(); return; }
    await openConv(ctx, ctx.S.ui.conv);
  },
};
