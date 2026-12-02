// Svi tekstovi sučelja (de-AT) na jednom mjestu.
export const de = {
  brand: 'Dog Sitter',
  nav: {
    home: 'Startseite',
    services: 'Leistungen',
    contact: 'Kontakt',
    signIn: 'Anmelden',
    signUp: 'Registrieren',
    signOut: 'Abmelden',
    account: 'Mein Konto',
    dashboard: 'Dashboard',
  },
  footer: {
    imprint: 'Impressum',
    privacy: 'Datenschutz',
    terms: 'AGB',
  },
  common: {
    loading: 'Wird geladen …',
    notFound: 'Diese Seite gibt es nicht.',
    comingSoon: 'Diese Seite wird gerade aufgebaut.',
    backHome: 'Zur Startseite',
  },
  home: {
    title: 'Liebevolle Hundebetreuung in Ihrer Nähe',
    intro:
      'Ich betreue Hunde mit Zeit, Ruhe und Erfahrung: beim Gassigehen, tagsüber, über Nacht oder bei Ihnen zu Hause. Ich habe selbst einen Hund und weiß, wie wichtig es ist, den eigenen Vierbeiner in guten Händen zu wissen.',
    medaTitle: 'Das ist Meda',
    meda: (age) => `Meda ist eine kastrierte Mischlingshündin, ${age} Jahre alt, und begleitet mich bei meiner Arbeit. Sie entscheidet mit, ob ein Hund zu uns passt.`,
    noticeTitle: 'Hinweis: Erst kennenlernen',
    notice:
      'Bevor ich Ihren Hund betreue, lernen wir uns kennen und prüfen, ob sich Ihr Hund mit Meda versteht. Dieses Kennenlernen ist kostenlos und Voraussetzung für alle weiteren Leistungen.',
    servicesLink: 'Leistungen und Preise ansehen',
    registerLink: 'Konto erstellen',
  },
  services: {
    title: 'Leistungen & Preise',
    free: 'kostenlos',
    needsMeetAndGreet: 'Nach dem Kennenlernen buchbar',
    arrival:
      'Die Anfahrt bis 1 km ist im Preis enthalten. Für jeden weiteren Kilometer verrechne ich € 0,50 (eine Strecke).',
    loadError: 'Die Leistungen konnten nicht geladen werden.',
  },
  contact: {
    title: 'Kontakt',
    intro: 'Haben Sie Fragen? Schreiben Sie mir. Ich melde mich so bald wie möglich.',
    name: 'Name',
    email: 'E-Mail-Adresse',
    message: 'Nachricht',
    submit: 'Nachricht senden',
    submitting: 'Wird gesendet …',
    sent: 'Danke für Ihre Nachricht. Ich melde mich bald bei Ihnen.',
    failed: 'Die Nachricht konnte nicht gesendet werden. Bitte versuchen Sie es später erneut.',
  },
  legal: {
    pending: 'Dieser Text wird noch ergänzt.',
  },
  signIn: {
    title: 'Anmelden',
    email: 'E-Mail-Adresse',
    password: 'Passwort',
    submit: 'Anmelden',
    submitting: 'Bitte warten …',
    noAccount: 'Noch kein Konto?',
    registerLink: 'Jetzt registrieren',
  },
  errors: {
    network: 'Der Server ist nicht erreichbar. Bitte versuchen Sie es später erneut.',
    generic: 'Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut.',
    byCode: {
      '[jwt_auth] incorrect_password': 'E-Mail-Adresse oder Passwort ist falsch.',
      '[jwt_auth] invalid_email': 'E-Mail-Adresse oder Passwort ist falsch.',
      '[jwt_auth] invalid_username': 'E-Mail-Adresse oder Passwort ist falsch.',
      jwt_auth_invalid_token: 'Ihre Sitzung ist abgelaufen. Bitte melden Sie sich erneut an.',
      email_not_verified: 'Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse.',
      meet_and_greet_required: 'Zuerst ist ein Kennenlerntermin mit Meda nötig.',
      rest_forbidden: 'Dafür haben Sie keine Berechtigung.',
      too_many_requests: 'Bitte warten Sie einen Moment.',
    },
  },
};
