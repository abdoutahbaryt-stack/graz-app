// Lernpfad in vier Etappen und was man damit freispielt (Avatar: Doktorhut, Medaille, Krone).
import { UNITS } from "./learn-data.js";

export const STAGES = [
  { id: "s1", n: ["Der Anfang", "The start", "Le début", "البداية"], u: ["greet", "numbers", "colors", "family", "school"] },
  { id: "s2", n: ["Zu Hause", "At home", "À la maison", "في البيت"], u: ["food", "home", "animals", "clothes", "days"] },
  { id: "s3", n: ["Mein Alltag", "My day", "Mon quotidien", "يومي"], u: ["daily", "freetime", "weather", "shopping"] },
  { id: "s4", n: ["In der Stadt", "In town", "En ville", "في المدينة"], u: ["town", "body", "jobs", "feasts"] },
];
export const ORDER = STAGES.flatMap((s) => s.u).map((id) => UNITS.find((u) => u.id === id)).filter(Boolean);
export const starsFor = (prog, tg, id) => prog?.lessons?.[`${tg}:${id}`] || 0;
export const stageDone = (prog, tg, st) => st.u.every((id) => starsFor(prog, tg, id) > 0);

// Wochen-Platz in der eigenen Gruppe (Erwachsene oder Kinder)
export function myPlace(rows, meId) {
  const mine = rows.find((r) => r.user_id === meId); if (!mine) return 0;
  const same = rows.filter((r) => !!r.kid === !!mine.kid && r.xp > 0);
  return same.findIndex((r) => r.user_id === meId) + 1;
}
// Freigespielt: Krone = Platz 1 der Woche, Medaille = Top 3, Doktorhut = eine Etappe ganz fertig (egal welche Sprache)
export function unlocks(prog, rows, meId) {
  const p = myPlace(rows || [], meId);
  const grad = ["de", "en", "fr"].some((tg) => STAGES.some((st) => stageDone(prog, tg, st)));
  return { crown: p === 1, medal: p >= 1 && p <= 3, grad };
}
