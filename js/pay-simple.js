// Einfache Lohn-Regel (Abdou, 23.12.2026) – gilt ab SIMPLE_FROM, ohne Anwesenheit und ohne Bonus:
//   Deutsch- und Spanisch-Gruppen: 200 DH für jede Person, die in diesem Monat bezahlt hat
//   alle anderen Gruppen: 40 % von dem, was bezahlt wurde
//   Lehrkräfte mit festem Monatsbetrag behalten ihn.
export const SIMPLE_FROM = "2026-12";
export const FLAT = 200, PCT = 40;
// gleiche Erkennung wie public.course_lang() in der Datenbank
export const isFlatCourse = (c) => {
  const l = String(c?.language || ""), n = String(c?.name || "");
  const of = (s) => /deut|germ|alle|ألمان/i.test(s) ? "de" : /fran|fren/i.test(s) ? "fr" : /espa|span|إسبان/i.test(s) ? "es" : /engl|angl/i.test(s) ? "en" : null;
  const lang = of(l) || of(n) || "en";
  return lang === "de" || lang === "es";
};
// Neue Schüler:innen (Abdou, 23.12.): im Monat der Anmeldung zählt nur die Zeit ab dem ersten Tag bis Monatsende,
// auch wenn der ganze Monat bezahlt wurde. Beispiel: Start am 16.11. → 15 von 30 Tagen → die Hälfte.
export const partOf = (start, m) => {
  if (!start || String(start).slice(0, 7) !== m) return 1;
  const day = Number(String(start).slice(8, 10)); const dim = new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0).getDate();
  return day >= 1 && day <= dim ? (dim - day + 1) / dim : 1;
};
