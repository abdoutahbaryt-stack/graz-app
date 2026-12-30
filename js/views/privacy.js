// Datenschutzerklärung (4 Sprachen). Öffentlich erreichbar unter #privacy, auch ohne Login.
// Hinweis: Entwurf – vor dem Start bitte rechtlich prüfen lassen (Marokko: Gesetz 09-08 / CNDP).
import { esc, icon } from "../ui.js";
import { lang } from "../i18n.js";

const UPDATED = "2026-11-26";
const TEXT = {
  de: { title: "Datenschutzerklärung", draft: "Entwurf – Stand", sections: [
    ["Wer ist verantwortlich?", "Graz Language Center, Dakhla (Marokko). Kontakt: {phones}. Bei Fragen zum Datenschutz wende dich an die Schulleitung."],
    ["Welche Daten speichern wir?", "Name, Benutzername, Rolle (Lehrkraft, Eltern, Schüler:in) und Kurszuordnung; Inhalte, die du selbst erstellst (Beiträge, Kommentare, Nachrichten, Fotos und Dateien); Erledigt-Status von Hausaufgaben; Anwesenheit; Prüfungsergebnisse; Krankmeldungen (Zeitraum und ein freiwilliger Grund); Lernfortschritt in den Spielen; deine Spracheinstellung. Für die Verwaltung der Kursgebühren speichert der Inhaber Betrag, Datum, Zeitraum und Zahlungsart. Bank- oder Kartennummern speichern wir nicht. Passwörter werden nur verschlüsselt gespeichert und sind für niemanden lesbar."],
    ["Wozu?", "Für die Organisation des Unterrichts, die Kommunikation zwischen Schule, Eltern und Schüler:innen, die Durchführung des Kursvertrags und die Lernangebote der App. Wir verkaufen keine Daten und zeigen keine Werbung."],
    ["Rechtsgrundlage", "Die Verarbeitung ist für den Kursvertrag erforderlich. Fotos von Schüler:innen veröffentlichen wir nur mit Einwilligung, die du jederzeit im Profil widerrufen kannst. Es gelten das marokkanische Gesetz 09-08 und, soweit anwendbar, die europäische DSGVO."],
    ["Wer sieht was?", "Eltern und Schüler:innen sehen nur Inhalte ihrer eigenen Kurse und ihre eigenen Chats mit Lehrkräften. Lehrkräfte sehen ihre Kurse und Schüler:innen. Zahlungsdaten sehen nur die Schulleitung und die von ihr freigegebene Rezeption; Lehrkräfte sehen nur, ob ein Kind ihrer Gruppe noch zahlen muss. Diese Regeln werden auf dem Server geprüft."],
    ["Blutspende-Aktion", "Wenn du einen Geschenk-Code holst, speichern wir deinen Namen, die gewählte Sprache, den Code und – nur wenn du sie angibst – deine Telefonnummer, damit die Rezeption dich erkennt und an das Geschenk erinnern kann. Dein Foto speichern wir nicht: Die Story entsteht nur auf deinem Handy."],
    ["Bestenliste und Tierbild", "Dein Name, dein Profilbild oder Tierbild und deine XP der Woche sind für andere Schüler:innen von Graz in der App sichtbar. Du kannst deinen Namen jederzeit im Profil verstecken. Auf Instagram zeigen wir einen Gewinner nur mit Zustimmung, bei Kindern nur mit Zustimmung der Eltern."],
    ["Dienstleister", "Datenbank, Anmeldung und Dateien: Supabase, Server in Frankfurt (EU). Auslieferung der App: Netlify. Die Schriftarten liefert die App selbst aus, ohne Verbindung zu Google. Benachrichtigungen laufen über den Push-Dienst deines Browsers (Apple, Google oder Mozilla) und enthalten keine Inhalte, nur z. B. „Neue Nachricht von …“."],
    ["Wie lange?", "Chats werden nach 2 Jahren gelöscht, Krankmeldungen nach 1 Jahr, Anwesenheitsdaten nach 3 Jahren. Zahlungsdaten bewahren wir so lange auf, wie es die Buchhaltung verlangt. Wenn du die Schule verlässt, wird dein Konto gesperrt und auf Wunsch gelöscht."],
    ["Deine Rechte", "Du kannst Auskunft über deine Daten verlangen, sie berichtigen oder löschen lassen und deine Foto-Einwilligung widerrufen. Wende dich dazu an die Schulleitung. Beschwerden kannst du bei der marokkanischen Datenschutzbehörde CNDP einreichen."],
  ] },
  en: { title: "Privacy policy", draft: "Draft – as of", sections: [
    ["Who is responsible?", "Graz Language Center, Dakhla (Morocco). Contact: {phones}. For privacy questions, please contact the school management."],
    ["What data do we store?", "Name, username, role (teacher, parent, student) and class membership; content you create (posts, comments, messages, photos and files); homework status; attendance; exam results; sick notes (period and an optional reason); learning progress in the games; your language setting. To manage course fees, the owner stores amount, date, period and payment method. We do not store bank or card numbers. Passwords are stored encrypted and cannot be read by anyone."],
    ["Why?", "To organise lessons, enable communication between school, parents and students, fulfil the course contract and provide the learning features of the app. We never sell data and show no ads."],
    ["Legal basis", "Processing is necessary for the course contract. Photos of students are only published with consent, which you can withdraw at any time in your profile. Moroccan Law 09-08 applies and, where applicable, the EU GDPR."],
    ["Who sees what?", "Parents and students only see content from their own classes and their own chats with teachers. Teachers see their classes and students. Payment data is visible only to the school management and the reception staff it authorises; teachers only see whether a child in their group still has to pay. These rules are enforced on the server."],
    ["Blood donation campaign", "When you get a gift code, we store your name, the chosen language, the code and – only if you give it – your phone number, so reception can recognise you and remind you of the gift. We do not store your photo: the story is made only on your phone."],
    ["Leaderboard and animal picture", "Your name, your profile or animal picture and your weekly XP are visible to other Graz students in the app. You can hide your name any time in your profile. We only show a winner on Instagram with consent, and for children only with the parents' consent."],
    ["Service providers", "Database, sign-in and files: Supabase, servers in Frankfurt (EU). App delivery: Netlify. Fonts are served by the app itself, with no connection to Google. Notifications use your browser's push service (Apple, Google or Mozilla) and contain no content, only e.g. “New message from …”."],
    ["How long?", "Chats are deleted after 2 years, sick notes after 1 year, attendance after 3 years. Payment records are kept as long as accounting rules require. When you leave the school, your account is locked and deleted on request."],
    ["Your rights", "You can request access to your data, have it corrected or deleted, and withdraw your photo consent. Please contact the school management. You can file complaints with the Moroccan data protection authority CNDP."],
  ] },
  fr: { title: "Politique de confidentialité", draft: "Projet – version du", sections: [
    ["Qui est responsable ?", "Graz Language Center, Dakhla (Maroc). Contact : {phones}. Pour toute question sur la protection des données, adresse-toi à la direction."],
    ["Quelles données conservons-nous ?", "Nom, nom d'utilisateur, rôle (enseignant, parent, élève) et inscription aux cours ; les contenus que tu crées (publications, commentaires, messages, photos et fichiers) ; l'état des devoirs ; les présences ; les résultats d'examens ; les absences signalées (période et motif facultatif) ; la progression dans les jeux ; ta langue. Pour gérer les frais de cours, le propriétaire enregistre le montant, la date, la période et le mode de paiement. Nous n'enregistrons aucun numéro bancaire ou de carte. Les mots de passe sont chiffrés et illisibles pour quiconque."],
    ["Pourquoi ?", "Pour organiser les cours, permettre la communication entre l'école, les parents et les élèves, exécuter le contrat de cours et proposer les activités d'apprentissage. Nous ne vendons aucune donnée et n'affichons aucune publicité."],
    ["Base légale", "Le traitement est nécessaire à l'exécution du contrat de cours. Les photos d'élèves ne sont publiées qu'avec consentement, révocable à tout moment dans le profil. La loi marocaine 09-08 s'applique ainsi que, le cas échéant, le RGPD européen."],
    ["Qui voit quoi ?", "Les parents et les élèves ne voient que les contenus de leurs propres cours et leurs discussions avec les enseignants. Les enseignants voient leurs cours et leurs élèves. Les données de paiement ne sont visibles que par la direction et l'accueil autorisé par elle ; les enseignants voient seulement si un enfant de leur groupe doit encore payer. Ces règles sont contrôlées sur le serveur."],
    ["Campagne de don du sang", "Quand tu obtiens un code cadeau, nous enregistrons ton nom, la langue choisie, le code et – seulement si tu le donnes – ton numéro de téléphone, pour que la réception te reconnaisse et te rappelle le cadeau. Nous n'enregistrons pas ta photo : la story est créée uniquement sur ton téléphone."],
    ["Classement et avatar", "Ton nom, ta photo de profil ou ton avatar et tes XP de la semaine sont visibles par les autres élèves de Graz dans l'appli. Tu peux cacher ton nom à tout moment dans le profil. Nous ne montrons un gagnant sur Instagram qu'avec son accord, et pour les enfants seulement avec l'accord des parents."],
    ["Prestataires", "Base de données, connexion et fichiers : Supabase, serveurs à Francfort (UE). Diffusion de l'appli : Netlify. Les polices sont fournies par l'appli elle-même, sans connexion à Google. Les notifications passent par le service push de ton navigateur (Apple, Google ou Mozilla) et ne contiennent aucun contenu, seulement par ex. « Nouveau message de … »."],
    ["Durée de conservation", "Les discussions sont supprimées après 2 ans, les absences après 1 an, les présences après 3 ans. Les paiements sont conservés aussi longtemps que la comptabilité l'exige. Si tu quittes l'école, ton compte est bloqué et supprimé sur demande."],
    ["Tes droits", "Tu peux demander l'accès à tes données, leur rectification ou leur suppression, et retirer ton consentement pour les photos. Adresse-toi à la direction. Tu peux déposer une réclamation auprès de la CNDP."],
  ] },
  ar: { title: "سياسة الخصوصية", draft: "مسودة – بتاريخ", sections: [
    ["من المسؤول؟", "مركز غراتس للغات، الداخلة (المغرب). للتواصل: {phones}. لأي سؤال حول حماية المعطيات، تواصل مع إدارة المركز."],
    ["ما هي المعطيات التي نحفظها؟", "الاسم، اسم المستخدم، الدور (أستاذ، ولي أمر، تلميذ) والدورات المسجل فيها؛ المحتوى الذي تنشئه بنفسك (منشورات، تعليقات، رسائل، صور وملفات)؛ حالة إنجاز الواجبات؛ الحضور؛ نتائج الامتحانات؛ إشعارات الغياب (المدة وسبب اختياري)؛ التقدم في ألعاب التعلم؛ لغة التطبيق. لتسيير رسوم الدورات، يحفظ المالك المبلغ والتاريخ والفترة وطريقة الدفع. لا نحفظ أي أرقام بنكية أو أرقام بطاقات. كلمات المرور محفوظة بشكل مشفر ولا يمكن لأحد قراءتها."],
    ["لماذا؟", "لتنظيم الدروس، والتواصل بين المدرسة والأولياء والتلاميذ، وتنفيذ عقد الدورة، وتقديم أنشطة التعلم في التطبيق. لا نبيع أي معطيات ولا نعرض إعلانات."],
    ["الأساس القانوني", "المعالجة ضرورية لتنفيذ عقد الدورة. لا ننشر صور التلاميذ إلا بموافقة، ويمكنك سحبها في أي وقت من الملف الشخصي. يُطبق القانون المغربي 09-08، وعند الاقتضاء اللائحة الأوروبية العامة لحماية البيانات."],
    ["من يرى ماذا؟", "يرى الأولياء والتلاميذ محتوى دوراتهم فقط ومحادثاتهم الخاصة مع الأساتذة. يرى الأساتذة دوراتهم وتلاميذهم. معطيات الأداء تراها الإدارة والاستقبال المرخص له فقط؛ ويرى الأساتذة فقط ما إذا كان على تلميذ من مجموعتهم الأداء. هذه القواعد تُفرض على الخادم."],
    ["حملة التبرع بالدم", "عندما تحصل على كود الهدية، نحفظ اسمك واللغة التي اخترتها والكود، ورقم هاتفك فقط إذا أعطيته، لكي يتعرف عليك الاستقبال ويذكّرك بالهدية. لا نحفظ صورتك: الستوري تُصنع على هاتفك فقط."],
    ["الترتيب وصورة الحيوان", "يظهر اسمك وصورتك أو صورة حيوانك ونقاط XP الأسبوعية لطلاب Graz الآخرين داخل التطبيق. يمكنك إخفاء اسمك في أي وقت من الملف الشخصي. لا ننشر اسم الفائز في إنستغرام إلا بموافقته، وللأطفال إلا بموافقة الوالدين."],
    ["مقدمو الخدمات", "قاعدة البيانات وتسجيل الدخول والملفات: Supabase، خوادم في فرانكفورت (الاتحاد الأوروبي). نشر التطبيق: Netlify. الخطوط مضمنة في التطبيق نفسه دون أي اتصال بـ Google. الإشعارات تمر عبر خدمة المتصفح (Apple أو Google أو Mozilla) ولا تتضمن أي محتوى، فقط مثل «رسالة جديدة من …»."],
    ["مدة الحفظ", "تُحذف المحادثات بعد سنتين، وإشعارات الغياب بعد سنة، ومعطيات الحضور بعد 3 سنوات. نحتفظ بمعطيات الأداء حسب ما تفرضه المحاسبة. عند مغادرة المدرسة يتم إيقاف الحساب وحذفه عند الطلب."],
    ["حقوقك", "يمكنك طلب الاطلاع على معطياتك وتصحيحها أو حذفها، وسحب موافقتك على الصور. تواصل مع الإدارة. يمكنك تقديم شكاية إلى اللجنة الوطنية لمراقبة حماية المعطيات ذات الطابع الشخصي (CNDP)."],
  ] },
};

export function html(ctx) {
  const T = TEXT[lang()] || TEXT.de; const phones = ctx.CONFIG.CONTACT_PHONES.join(" · ");
  return `
  <div class="privacy-page">
    <div class="privacy-card">
      <button class="link-btn" data-act="privBack">${icon("back", 18, "flip")} ${esc(ctx.t("back"))}</button>
      <img src="assets/logo-wide.jpg" alt="${esc(ctx.CONFIG.SCHOOL_NAME)}" class="privacy-logo">
      <h1>${esc(T.title)}</h1>
      <p class="muted small">${esc(ctx.t("as_of"))} ${esc(UPDATED)}</p>
      ${T.sections.map(([h, p]) => `<section><h2>${esc(h)}</h2><p>${esc(p.replace("{phones}", phones))}</p></section>`).join("")}
      <section id="imprint"><h2>${esc(ctx.t("imprint"))}</h2><p>${[ctx.CONFIG.LEGAL_ENTITY || ctx.CONFIG.SCHOOL_NAME, ctx.CONFIG.LEGAL_RESPONSIBLE, ctx.CONFIG.CONTACT_ADDRESS || ctx.CONFIG.SCHOOL_CITY + " (Maroc)", phones, ctx.CONFIG.CONTACT_EMAIL].filter(Boolean).map(esc).join("<br>")}</p></section>
    </div>
  </div>`;
}
export const actions = { privBack(ctx) { if (history.length > 1) history.back(); else ctx.go("feed"); } };
