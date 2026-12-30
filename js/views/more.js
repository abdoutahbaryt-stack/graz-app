// „Mehr“: alles, was nicht jeden Tag gebraucht wird (Abdou, 02.12.): Neuigkeiten, Stundenplan, Hausaufgaben, Termine, Lernen, Nachrichten, Kontakt, Profil
import { esc, icon } from "../ui.js";

export function html(ctx) {
  const { t, S, isAdmin, hasPay } = ctx; const r = S.me.role; const owner = !!S.me.is_owner;
  const L = [
    ["#school", "calendar", "mo_school"], ["#learn", "learn", "learn"], ["#messages", "chat", "messages"],
    ...(ctx.isStaff() ? [["#dtest", "star", "dt_list"]] : []),
    ...(isAdmin() ? [["#students", "users", "tk_students"]] : []),
    ...(isAdmin() ? [["#teach", "school", "tk_groups"], ["#admin", "shield", "admin"]] : []),
    ...(hasPay() && r !== "teacher" ? [["#calls", "phone", "cl_title"], ["#desk", "wallet", "desk"]] : []),
    ...(owner ? [["#pay", "chart", "pay"]] : []),
    ["kontakt.html", "letter", "mo_contact"], ["#profile", "user", "profile"],
  ];
  return `<div class="page"><h1 class="page-title">${icon("plus", 26)} ${esc(t("more"))}</h1>
    <section class="card mo-list">${L.map(([h, ic, k]) => `<a class="mo-row" href="${h}">${icon(ic, 22)}<span class="grow">${esc(t(k))}</span>›</a>`).join("")}</section></div>`;
}
