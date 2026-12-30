// =====================================================================
//  Hier die Zugangsdaten von Supabase eintragen (siehe ANLEITUNG.md).
//  Solange die Felder leer sind, läuft die App im DEMO-MODUS
//  mit Beispieldaten, die nur in diesem Browser gespeichert werden.
// =====================================================================
export const CONFIG = {
  SUPABASE_URL: "https://ymqqsaenqhhthlsdkzzl.supabase.co",        // z. B. "https://abcdefgh.supabase.co"
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InltcXFzYWVucWhodGhsc2RrenpsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg2NTk3NzgsImV4cCI6MjExNDIzNTc3OH0.5J_w_p26G-hgKibC3j4mxoEevJK0xHNeWVNejuZZvqI",   // "anon public" Key aus Supabase → Project Settings → API
  LOGIN_DOMAIN: "users.graz-center.app", // muss zur Edge Function passen
  VAPID_PUBLIC_KEY: "",    // für Push-Benachrichtigungen, erzeugen mit werkzeuge/push-schluessel.html
  SCHOOL_NAME: "Graz Language Center",
  SCHOOL_CITY: "Dakhla",
  CONTACT_PHONES: ["+212 710-351133", "+43 660 1229003"],
  // Für Kontakt und Impressum: leere Felder werden nicht angezeigt
  CONTACT_ADDRESS: "",
  CONTACT_EMAIL: "",
  OFFICE_HOURS: "",
  LEGAL_ENTITY: "Graz language center SARL AU · RC 30331 (Dakhla) · ICE 003800103000036", // Quelle: öffentliches Firmenregister, immatrikuliert 03.09.2025
  LEGAL_RESPONSIBLE: "",
  // Öffentliche Adresse der App: daraus entstehen die QR-Links der Tüten (…/#k/CODE)
  PUBLIC_URL: "https://abdoutahbaryt-stack.github.io/graz-app/",
  // Partner-Logos für die Story der Kampagne (Original-Dateien in app/assets/kampagne/ ablegen).
  // Fehlt eine Datei, wird sie einfach weggelassen. Das Graz-Logo kommt immer zuerst und etwas größer.
  CAMPAIGN_LOGOS: ["assets/kampagne/partner-1.png", "assets/kampagne/partner-2.png", "assets/kampagne/partner-3.png"],
};
// Die Demo-Seite (demo.html) setzt GLC_FORCE_DEMO und bleibt damit immer getrennt von echten Daten.
export const DEMO = !!globalThis.GLC_FORCE_DEMO || !CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY;
