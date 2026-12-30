// WhatsApp-Texte an Schüler:innen: Kind → an die Eltern, Erwachsene → direkt an die Person.
// Sprache pro Person (msg_lang: ar | fr), Standard Arabisch. Kind = is_kid, sonst automatisch aus dem Gruppennamen ("Kids").

export const isKid = (s, course) => (s?.is_kid === true || s?.is_kid === false) ? s.is_kid : /kid|enfant|طفل/i.test(String(course?.name || s?.course || ""));
const first = (n) => String(n || "").trim().split(/\s+/)[0] || "";
const dmy = (iso) => String(iso || "").split("-").reverse().join(".");

const T = {
  pay: {
    ar: { kid: (s, a, d) => `السلام عليكم${s.parent_name ? " " + s.parent_name : ""}، تذكير من مركز غراتس للغات بالداخلة: موعد أداء واجب الشهر الخاص بطفلكم ${first(s.name)} هو ${d}. المبلغ: ${a} درهم. شكرا لكم!`,
          adult: (s, a, d) => `السلام عليكم ${first(s.name)}، تذكير من مركز غراتس للغات بالداخلة: موعد أداء واجب الشهر ديالك هو ${d}. المبلغ: ${a} درهم. شكرا لك!` },
    fr: { kid: (s, a, d) => `Bonjour${s.parent_name ? " " + s.parent_name : ""}, petit rappel du Graz Language Center Dakhla : le paiement mensuel de votre enfant ${first(s.name)} est prévu le ${d}. Montant : ${a} DH. Merci !`,
          adult: (s, a, d) => `Bonjour ${first(s.name)}, petit rappel du Graz Language Center Dakhla : ton paiement mensuel est prévu le ${d}. Montant : ${a} DH. Merci !` },
  },
  absent: {
    ar: { kid: (s, d) => `السلام عليكم، معكم مركز غراتس للغات بالداخلة. طفلكم ${first(s.name)} لم يحضر الحصة يوم ${d}. هل كل شيء بخير؟`,
          adult: (s, d) => `السلام عليكم ${first(s.name)}، معك مركز غراتس للغات بالداخلة. ما شفناكش فالحصة يوم ${d}. واش كلشي بخير؟` },
    fr: { kid: (s, d) => `Bonjour, ici le Graz Language Center Dakhla. Votre enfant ${first(s.name)} n'était pas en cours le ${d}. Tout va bien ?`,
          adult: (s, d) => `Bonjour ${first(s.name)}, ici le Graz Language Center Dakhla. Tu n'étais pas en cours le ${d}. Tout va bien ?` },
  },
  invite: {
    ar: { kid: (s, u, l) => `السلام عليكم، هذا حساب طفلكم ${first(s.name)} في تطبيق مركز غراتس للغات بالداخلة.\nاسم المستخدم: ${u}\n1) افتحوا الرابط واختاروا كلمة السر: ${l}\n2) خلّوا ${first(s.name)} يجتاز اختبار المستوى وحده بدون مساعدة.\n\nهذا مهم: بهذا الاختبار نعرف مستواه الحقيقي، وكل 3 أشهر نعاود نختبره باش نتبعو واش كيتحسن ولا لا. ملي كيتقدم كياخد شهادة، وكتشوفو التقدم ديالو فالتطبيق.`,
          adult: (s, u, l) => `مرحبا ${first(s.name)}! هذا حسابك في تطبيق مركز غراتس للغات بالداخلة.\nاسم المستخدم: ${u}\n1) افتح الرابط واختر كلمة السر: ${l}\n2) اجتز اختبار المستوى وحدك.\n\nبهذا نعرف مستواك ونتبعو التقدم ديالك كل 3 أشهر، ومع كل مستوى جديد تاخد شهادة.` },
    fr: { kid: (s, u, l) => `Bonjour, voici le compte de votre enfant ${first(s.name)} dans l'app du Graz Language Center Dakhla.\nIdentifiant : ${u}\n1) Ouvrez le lien et choisissez un mot de passe : ${l}\n2) Laissez ${first(s.name)} passer le test de niveau seul, sans aide.\n\nC'est important : ce test montre son vrai niveau, et tous les 3 mois nous le testons à nouveau pour suivre ses progrès. À chaque nouveau niveau, il reçoit un certificat.`,
          adult: (s, u, l) => `Bonjour ${first(s.name)} ! Voici ton compte dans l'app du Graz Language Center Dakhla.\nIdentifiant : ${u}\n1) Ouvre le lien et choisis un mot de passe : ${l}\n2) Passe le test de niveau seul(e).\n\nAinsi nous connaissons ton niveau et suivons tes progrès tous les 3 mois ; à chaque nouveau niveau, tu reçois un certificat.` },
  },
  test: {
    ar: { kid: (s, u, l) => `السلام عليكم، المرجو فتح تطبيق مركز غراتس للغات بحساب ${first(s.name)} (${u}) وخلّيه يجتاز اختبار المستوى وحده: ${l}\nبهذا نتبعو التقدم ديالو كل 3 أشهر.`,
          adult: (s, u, l) => `مرحبا ${first(s.name)}! افتح تطبيق مركز غراتس للغات (${u}) واجتز اختبار المستوى وحدك: ${l}\nبهذا نتبعو التقدم ديالك كل 3 أشهر.` },
    fr: { kid: (s, u, l) => `Bonjour, merci d'ouvrir l'app du Graz Language Center avec le compte de ${first(s.name)} (${u}) et de le laisser passer le test de niveau seul : ${l}\nAinsi nous suivons ses progrès tous les 3 mois.`,
          adult: (s, u, l) => `Bonjour ${first(s.name)} ! Ouvre l'app du Graz Language Center (${u}) et passe le test de niveau seul(e) : ${l}\nAinsi nous suivons tes progrès tous les 3 mois.` },
  },
};

const pick = (kind, s, course) => { const L = s?.msg_lang === "fr" ? "fr" : "ar"; return T[kind][L][isKid(s, course) ? "kid" : "adult"]; };
export const payMsg = (s, course, amount) => pick("pay", s, course)(s, amount, dmy(s.next_payday));
export const absentMsg = (s, course, day) => pick("absent", s, course)(s, dmy(day));
export const inviteMsg = (s, course, username, link, active) => pick(active ? "test" : "invite", s, course)(s, username, link);
// Eltern-Konto (eine Telefonnummer = ein Konto für alle Kinder)
const PARENT = {
  ar: { fresh: (s, u, l) => `\n\n👨‍👩‍👧 حساب الوالدين (فيه جميع أطفالكم في مكان واحد: الحصص، الأداء، ملاحظات الأستاذ):\nاسم المستخدم: ${u}\nافتحوا الرابط واختاروا كلمة السر: ${l}`,
        added: (s, u) => `\n\n👨‍👩‍👧 تمت إضافة ${first(s.name)} إلى حساب الوالدين ديالكم (${u}).` },
  fr: { fresh: (s, u, l) => `\n\n👨‍👩‍👧 Compte parents (tous vos enfants au même endroit : cours, paiements, remarques du prof) :\nIdentifiant : ${u}\nOuvrez le lien et choisissez un mot de passe : ${l}`,
        added: (s, u) => `\n\n👨‍👩‍👧 ${first(s.name)} a été ajouté(e) à votre compte parents (${u}).` },
};
export const parentMsg = (s, parent, link) => { if (!parent) return ""; const L = s?.msg_lang === "fr" ? "fr" : "ar"; return parent.token ? PARENT[L].fresh(s, parent.username, link) : PARENT[L].added(s, parent.username); };
