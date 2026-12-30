// Bücher "Deutsch in Dakhla" in der App. Welches Buch jemand sieht, bestimmt das Niveau der Gruppe (Kurs-Feld "level": A1.1 / A1.2).
// Lektionen ohne "load" sind noch nicht in der App (werden gesperrt angezeigt).
export const BOOKS = [
  { id: "a11", level: "A1.1", kind: "Arbeitsbuch", cover: "assets/wb/cover-a11.jpg", lessons: [
    { n: 1, title: "Guten Tag! Ich heiße …", load: () => import("./a11-1.js") }, { n: 2, title: "Meine Familie", load: () => import("./a11-2.js") }, { n: 3, title: "Einkaufen", load: () => import("./a11-3.js") },
    { n: 4, title: "Meine Wohnung", load: () => import("./a11-4.js") }, { n: 5, title: "Mein Tag", load: () => import("./a11-5.js") }, { n: 6, title: "Freizeit", load: () => import("./a11-6.js") }, { n: 7, title: "Lernen und Schule", load: () => import("./a11-7.js") }] },
  { id: "a12", level: "A1.2", kind: "Kursbuch", cover: "assets/wb/cover-a12.jpg", lessons: [
    { n: 8, title: "Beruf und Arbeit", load: () => import("./a12-8.js") }, { n: 9, title: "Ämter und Papiere", load: () => import("./a12-9.js") }, { n: 10, title: "Gesundheit", load: () => import("./a12-10.js") },
    { n: 11, title: "In der Stadt", load: () => import("./a12-11.js") }, { n: 12, title: "Kundenservice", load: () => import("./a12-12.js") }, { n: 13, title: "Kleidung", load: () => import("./a12-13.js") }, { n: 14, title: "Feste", load: () => import("./a12-14.js") }] },
];

// Gruppe → Buch: Niveau-Feld "A1.1"/"A1.2" (oder im Gruppennamen), nur bei Deutsch
export function bookForCourse(c) {
  if (!c) return null;
  const txt = `${c.level || ""} ${c.name || ""}`;
  const de = /deut|germ|allem/i.test(`${c.language || ""} ${c.name || ""}`);
  if (!de) return null;
  if (/A1\.2/.test(txt)) return BOOKS[1];
  if (/A1\.1/.test(txt)) return BOOKS[0];
  return null;
}

// Lektion laden; Erklärungen (Regeln) aller geladenen Lektionen werden gesammelt
export const RULES = {};
const cache = {};
export async function loadLesson(book, n) {
  const k = `${book.id}-${n}`;
  if (cache[k]) return cache[k];
  const l = book.lessons.find((x) => x.n === n);
  if (!l?.load) return null;
  const m = await l.load();
  Object.assign(RULES, m.LESSON.rules || {});
  if (m.WHY) Object.entries(m.WHY).forEach(([r, arr]) => arr.forEach((w, i) => { if (RULES[r]?.pr[i]) RULES[r].pr[i].w = w; }));
  // Regeln aus A1.1 Lektion 1 werden überall gebraucht (du/Sie, W-Fragen, Lesen, Position 2, Formular)
  if (!(book.id === "a11" && n === 1) && !RULES.formal) await loadLesson(BOOKS[0], 1);
  return (cache[k] = m.LESSON);
}
