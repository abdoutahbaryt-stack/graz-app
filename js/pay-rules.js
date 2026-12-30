// Lohn der Lehrkräfte – alte und neue Regel nebeneinander (für Demo und Vergleich im Büro).
// Die echte Rechnung macht die Datenbank (pay_preview_core, schema-v34); diese Datei rechnet genauso.
//
// ALT: 40 % des Monatsbetrags, verteilt auf die Stunden im Monat, nur für Stunden mit "anwesend"/"verspätet".
// NEU (ab 1. November 2026):
//   - aktive Schüler:in: jede Stunde zählt, auch "fehlt" / "entschuldigt" und (Regel B, 29.11.) auch ohne Eintrag – die Anwesenheit ist nur ein Hinweis
//   - inaktiv gesetzt (aufgehört): zählt nur bis zum letzten Tag, an dem sie/er da war; danach nichts
//   - Anteil pro Person: 40 % (bzw. der Satz der Lehrkraft) + Bonus nach der 3-Monats-Prüfung (5 oder 10), ab dem 1. des Folgemonats
//   - ausgefallene Tage (gesperrt) zählen nie; nur bezahlte Zeit zählt (Zahltag nach der Stunde)
//   - andere Gruppe (z. B. vor einem Gruppenwechsel): zählt nur, wenn die Person da war
//   - Geschenk-Code: im Rabatt-Monat ist die Basis der bezahlte Betrag (Monatspreis minus Rabatt)
//   - Kommt jemand morgens statt abends zur gleichen Lehrkraft: in der EIGENEN Gruppe als "anwesend" eintragen (auch am nächsten Tag)
// Ergebnis pro Gruppe: { earned, waiting, old }, Geldbeträge in DH.

export function payPreview({ lessons, students, att, percentOf = () => 40, perStudentOf = () => null, newFrom = "2026-11-01", startDay = "0000-00-00", strictFrom = "2026-12-01", today = new Date().toISOString().slice(0, 10) }) {
  const out = {};
  const perCourse = {}; lessons.forEach((l) => { perCourse[l.course_id] = (perCourse[l.course_id] || 0) + 1; });
  const mark = new Map(att.map((a) => [a.course_id + "|" + a.student_id + "|" + a.day, a.status]));
  const lastHere = {}; att.forEach((a) => { if (["present", "late"].includes(a.status) && (!lastHere[a.student_id] || a.day > lastHere[a.student_id])) lastHere[a.student_id] = a.day; });
  for (const l of lessons) {
    const o = (out[l.course_id] ||= { course_id: l.course_id, teacher: l.teacher, planned: perCourse[l.course_id], earned: 0, waiting: 0, old: 0, students: {} });
    if (l.blocked) continue;
    for (const s of students) {
      if (s.signing_date && s.signing_date > l.day) continue;
      const st = mark.get(l.course_id + "|" + s.id + "|" + l.day) || null;
      const came = st === "present" || st === "late";
      const home = s.course_id === l.course_id;
      if (!home && !came) continue;                                          // andere Gruppe (z. B. vor dem Gruppenwechsel): nur wenn da
      // Geschenk-Code (z. B. Blutspende): im Rabatt-Monat zählt nur, was wirklich bezahlt wurde (400 statt 500)
      const promo = (s.promo || []).find((x) => l.day >= x.from && l.day < x.to);
      const fee = Math.max((Number(s.fee) || 0) - (promo ? Number(promo.discount) || 0 : 0), 0); const n = perCourse[l.course_id];
      const covered = !!s.next_payday && s.next_payday > l.day;
      // alt
      if (came && covered) o.old += fee * percentOf(l.teacher) / 100 / n;
      // neu
      let counts;
      if (l.day < newFrom || !home) counts = came || (home && !st && l.day < startDay && s.active);   // vor dem Start oder andere Gruppe
      else if (!s.active) counts = l.day <= (lastHere[s.id] || s.stopped_at || "");                 // aufgehört: bis zum letzten Besuch (sonst Stopp-Datum)
      else if (came) counts = true;                                                                   // da gewesen
      else if (!st && l.day < startDay) counts = true;                                                // vor der Anwesenheitsliste
      else if (!st && l.day >= strictFrom) counts = false;                                            // ab 1.12.: nicht eingetragen = nicht bezahlt
      else counts = !!lastHere[s.id] && l.day <= lastHere[s.id];                                      // Regel C: gefehlt/nicht eingetragen nur, wenn danach wiedergekommen
      // Nachweis pro Person: nicht eingetragene Stunde (zählt nicht, kostet die Lehrkraft Geld)
      const dt = () => (o.students[s.id] ||= { student_id: s.id, fee: Number(s.fee) || 0, discount: 0, rate: 0, came: 0, absent: 0, auto: 0, unmarked: 0, earned: 0, waiting: 0 });
      if (home && s.active && !st && l.day >= startDay && l.day >= newFrom && l.day < today) dt().unmarked++;   // Hinweis: nicht eingetragen
      if (!counts) continue;
      const sh = !s.share_from || l.day >= s.share_from ? Number(s.share) : Number(s.prev_share || 40);   // Bonus gilt ab dem Monat nach der Prüfung
      const pct = percentOf(l.teacher) + (sh > 40 ? sh - 40 : 0);
      const per = perStudentOf(l.teacher); const v = per != null ? per / n : fee * pct / 100 / n;   // fester Betrag pro Schüler:in (z. B. 200 DH) oder Prozent
      if (covered) o.earned += v; else o.waiting += v;
      const d = dt(); d.discount = Math.max(d.discount, promo ? Number(promo.discount) || 0 : 0); d.rate = Math.max(d.rate, v);
      if (came) d.came++; else if (st) d.absent++; else d.auto++;
      if (covered) d.earned += v; else d.waiting += v;
    }
  }
  return Object.values(out).map((o) => ({ ...o, earned: round(o.earned), waiting: round(o.waiting), old: round(o.old) }));
}
const round = (x) => Math.round(x * 100) / 100;
