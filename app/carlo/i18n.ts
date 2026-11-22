export const LIVE_LANGS = ["de", "en", "it", "hr"] as const;
export type LiveLang = (typeof LIVE_LANGS)[number];

/** Bare /carlo (and the old /live) redirects to one of these by browser language (see proxy.ts). */
export function carloPath(lang: LiveLang) {
  return `/carlo/${lang}`;
}

/** The best language we offer for an Accept-Language header, German if none matches. */
export function liveLangFor(acceptLanguage: string | null): LiveLang {
  const ranked = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return {
        base: tag.split("-")[0].toLowerCase(),
        q: q ? Number(q.trim().slice(2)) : 1,
      };
    })
    .filter((entry) => entry.q > 0)
    .sort((a, b) => b.q - a.q);
  const match = ranked.find((entry) =>
    (LIVE_LANGS as readonly string[]).includes(entry.base),
  );
  return (match?.base as LiveLang | undefined) ?? "de";
}

type Unit = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

type LiveText = {
  locale: string;
  languageName: string;
  heading: string;
  /** The poster's headline. */
  motto: string;
  lead: string;
  /** Highlighted where it appears in `lead`. */
  mother: string;
  live: string;
  programme: {
    mass: string;
    massNote: string;
    meeting: string;
    film: string;
    parish: string;
    cinema: string;
  };
  /** `howTo` explains the Megaplex shop, where buyers need an account. */
  tickets: { link: string; soon: string; howTo: string };
  /** Answers to visitors' questions: registration and getting to the cinema. */
  practical: {
    heading: string;
    registrationTitle: string;
    registration: string;
    routeTitle: string;
    route: string;
    routeLink: string;
  };
  livestreamHeading: string;
  units: { days: Unit; hours: Unit; minutes: Unit; seconds: Unit };
  notYet: string;
  startsHere: string;
  startingSoon: string;
  openStream: string;
  /** Replaces `lead` now that the event is over. */
  thanksLead: string;
  recordingHeading: string;
  recording: string;
  /** Shown site-wide to visitors whose browser prefers this language; German has none. */
  banner?: { text: string; link: string };
};

export const LIVE_TEXT: Record<LiveLang, LiveText> = {
  de: {
    locale: "de-AT",
    languageName: "Deutsch",
    heading: "Hl. Carlo Acutis",
    motto: "Jesus erkennen mit dem Heiligen Carlo Acutis",
    lead: "Seine Mutter Antonia Salzano Acutis kommt zu uns in die Pfarre Emmaus!",
    mother: "Antonia Salzano Acutis",
    live: "Live",
    programme: {
      mass: "Hl. Messe zu Ehren des Heiligen Carlo Acutis",
      massNote:
        "Auf Deutsch, Kroatisch, Italienisch und Englisch. Auch im Livestream, siehe unten.",
      meeting: "Begegnung mit seiner Mutter",
      film: "Premiere des Films über Carlo, mit Ansprache seiner Mutter Antonia",
      parish: "Pfarre Emmaus am Wienerberg, Tesarekplatz 2, 1100 Wien",
      cinema: "Kino Hollywood Megaplex Gasometer, Guglgasse 11, 1110 Wien",
    },
    tickets: {
      link: "Kinokarten beim Megaplex kaufen",
      soon: "Wird freigeschaltet, sobald Karten erhältlich sind",
      howTo:
        "Die Karten verkauft das Kino direkt: Im Ticketshop des Megaplex die Vorstellung am 21. November um 19:00 oder 19:20 Uhr wählen, Plätze aussuchen, mit Ihrer E-Mail-Adresse ein Megaplex-Konto anlegen (oder sich anmelden) und bezahlen. Das E-Ticket finden Sie danach in Ihrem Konto unter „Meine Tickets“.",
    },
    practical: {
      heading: "Gut zu wissen",
      registrationTitle: "Anmeldung",
      registration:
        "Für die Hl. Messe und die Begegnung mit Antonia Salzano Acutis ist keine Anmeldung nötig, kommen Sie einfach vorbei. Nur für den Film braucht man eine Kinokarte.",
      routeTitle: "Von der Pfarre zum Kino",
      route:
        "Das Kino Hollywood Megaplex liegt direkt bei der U3-Station Gasometer. Von der Pfarre kommen Sie am besten mit den Öffis hin; die aktuelle Verbindung zeigt der Routenplaner.",
      routeLink: "Route mit Öffis anzeigen",
    },
    livestreamHeading: "Livestream der Hl. Messe",
    units: {
      days: { one: "Tag", other: "Tage" },
      hours: { one: "Stunde", other: "Stunden" },
      minutes: { one: "Minute", other: "Minuten" },
      seconds: { one: "Sekunde", other: "Sekunden" },
    },
    notYet: "Der Stream ist noch nicht verfügbar",
    startsHere: "Er startet hier kurz vor Beginn der Hl. Messe.",
    startingSoon: "Der Livestream beginnt in Kürze",
    openStream: "Stream in neuem Fenster öffnen",
    thanksLead:
      "Danke an alle, die mit uns und Antonia Salzano Acutis gefeiert haben, in der Kirche und im Livestream!",
    recordingHeading: "Aufzeichnung der Hl. Messe",
    recording: "Aufzeichnung ansehen",
  },
  en: {
    locale: "en-GB",
    languageName: "English",
    heading: "Saint Carlo Acutis",
    motto: "Recognising Jesus with Saint Carlo Acutis",
    lead: "His mother, Antonia Salzano Acutis, is coming to the Emmaus parish in Vienna!",
    mother: "Antonia Salzano Acutis",
    live: "Live",
    programme: {
      mass: "Holy Mass in honour of Saint Carlo Acutis",
      massNote:
        "In German, Croatian, Italian and English. Also streamed live below.",
      meeting: "Meeting with his mother",
      film: "Premiere of the film about Carlo, with an address by his mother Antonia",
      parish: "Emmaus parish church, Tesarekplatz 2, 1100 Vienna",
      cinema: "Hollywood Megaplex Gasometer cinema, Guglgasse 11, 1110 Vienna",
    },
    tickets: {
      link: "Buy cinema tickets from Megaplex",
      soon: "Available as soon as tickets go on sale",
      howTo:
        "Tickets are sold by the cinema itself, in its German-language shop: choose the screening on 21 November at 19:00 or 19:20, pick your seats, create a Megaplex account with your email address (or sign in) and pay. Your e-ticket will then be in your account under “Meine Tickets”.",
    },
    practical: {
      heading: "Good to know",
      registrationTitle: "Registration",
      registration:
        "No registration is needed for the Holy Mass or the meeting with Antonia Salzano Acutis, just come along. Only the film requires a cinema ticket.",
      routeTitle: "From the parish to the cinema",
      route:
        "The Hollywood Megaplex cinema is right by the U3 underground station Gasometer. From the parish, public transport is the best way to get there; the route planner shows the current connection.",
      routeLink: "Show public transport route",
    },
    livestreamHeading: "Livestream of the Holy Mass",
    units: {
      days: { one: "Day", other: "Days" },
      hours: { one: "Hour", other: "Hours" },
      minutes: { one: "Minute", other: "Minutes" },
      seconds: { one: "Second", other: "Seconds" },
    },
    notYet: "The stream is not available yet",
    startsHere: "It will start here shortly before Mass begins.",
    startingSoon: "The livestream is about to start",
    openStream: "Open the stream in a new window",
    thanksLead:
      "Thank you to everyone who celebrated with us and Antonia Salzano Acutis, in church and on the livestream!",
    recordingHeading: "Recording of the Holy Mass",
    recording: "Watch the recording",
    banner: {
      text: "On Saturday, 21 November, at 16:00 we will livestream a Holy Mass with the mother of Saint Carlo Acutis, celebrated partly in English.",
      link: "Livestream, cinema tickets and all details",
    },
  },
  it: {
    locale: "it-IT",
    languageName: "Italiano",
    heading: "San Carlo Acutis",
    motto: "Riconoscere Gesù con San Carlo Acutis",
    lead: "Sua madre, Antonia Salzano Acutis, viene a trovarci nella parrocchia Emmaus di Vienna!",
    mother: "Antonia Salzano Acutis",
    live: "In diretta",
    programme: {
      mass: "Santa Messa in onore di San Carlo Acutis",
      massNote:
        "In tedesco, croato, italiano e inglese. Anche in diretta streaming qui sotto.",
      meeting: "Incontro con sua madre",
      film: "Anteprima del film su Carlo, sarà presente sua madre Antonia",
      parish: "Chiesa Emmaus, Tesarekplatz 2, 1100 Vienna",
      cinema: "Cinema Hollywood Megaplex Gasometer, Guglgasse 11, 1110 Vienna",
    },
    tickets: {
      link: "Acquista i biglietti al Megaplex",
      soon: "Disponibile non appena i biglietti saranno in vendita",
      howTo:
        "I biglietti li vende direttamente il cinema, nel suo shop in tedesco: scegliete la proiezione del 21 novembre alle 19:00 o alle 19:20, selezionate i posti, create un account Megaplex con il vostro indirizzo e-mail (oppure accedete) e pagate. L’e-ticket si trova poi nel vostro account alla voce «Meine Tickets».",
    },
    practical: {
      heading: "Buono a sapersi",
      registrationTitle: "Iscrizione",
      registration:
        "Per la Santa Messa e l’incontro con Antonia Salzano Acutis non serve iscriversi: venite semplicemente. Solo per il film serve un biglietto del cinema.",
      routeTitle: "Dalla parrocchia al cinema",
      route:
        "Il cinema Hollywood Megaplex si trova direttamente presso la stazione della metropolitana U3 Gasometer. Dalla parrocchia conviene andarci con i mezzi pubblici; il collegamento aggiornato è indicato nel calcolatore di percorso.",
      routeLink: "Mostra il percorso con i mezzi pubblici",
    },
    livestreamHeading: "Diretta streaming della Santa Messa",
    units: {
      days: { one: "giorno", other: "giorni" },
      hours: { one: "ora", other: "ore" },
      minutes: { one: "minuto", other: "minuti" },
      seconds: { one: "secondo", other: "secondi" },
    },
    notYet: "La diretta non è ancora disponibile",
    startsHere: "Inizierà qui poco prima della Messa.",
    startingSoon: "La diretta sta per iniziare",
    openStream: "Apri la diretta in una nuova finestra",
    thanksLead:
      "Grazie a tutti coloro che hanno celebrato con noi e con Antonia Salzano Acutis, in chiesa e in diretta streaming!",
    recordingHeading: "Registrazione della Santa Messa",
    recording: "Guarda la registrazione",
    banner: {
      text: "Sabato 21 novembre alle 16:00 trasmetteremo in diretta una Santa Messa con la madre di San Carlo Acutis, celebrata in parte in italiano.",
      link: "Diretta, biglietti del cinema e tutte le informazioni",
    },
  },
  hr: {
    locale: "hr-HR",
    languageName: "Hrvatski",
    heading: "Sveti Carlo Acutis",
    motto: "Prepoznati Isusa sa svetim Carlom Acutisom",
    lead: "Njegova majka Antonia Salzano Acutis dolazi u župu Emmaus u Beču!",
    mother: "Antonia Salzano Acutis",
    live: "Uživo",
    programme: {
      mass: "Sveta misa u čast svetog Carla Acutisa",
      massNote:
        "Na njemačkom, hrvatskom, talijanskom i engleskom jeziku. Prenosi se i uživo, vidi niže.",
      meeting: "Susret s njegovom majkom",
      film: "Premijera filma o Carlu, uz obraćanje njegove majke Antonije",
      parish: "Crkva Emmaus, Tesarekplatz 2, 1100 Beč",
      cinema: "Kino Hollywood Megaplex Gasometer, Guglgasse 11, 1110 Beč",
    },
    tickets: {
      link: "Kupi ulaznice u Megaplexu",
      soon: "Bit će dostupno čim ulaznice budu u prodaji",
      howTo:
        "Ulaznice prodaje izravno kino, u svojoj trgovini na njemačkom jeziku: odaberite projekciju 21. studenoga u 19:00 ili 19:20, izaberite mjesta, otvorite Megaplex račun sa svojom e-mail adresom (ili se prijavite) i platite. E-ulaznicu zatim pronađite u svom računu pod „Meine Tickets”.",
    },
    practical: {
      heading: "Dobro je znati",
      registrationTitle: "Prijava",
      registration:
        "Za svetu misu i susret s Antonijom Salzano Acutis prijava nije potrebna, slobodno dođite. Samo za film potrebna je ulaznica za kino.",
      routeTitle: "Od župe do kina",
      route:
        "Kino Hollywood Megaplex nalazi se odmah uz stanicu podzemne željeznice U3 Gasometer. Od župe najbolje je doći javnim prijevozom; trenutačnu vezu pokazuje planer rute.",
      routeLink: "Prikaži rutu javnim prijevozom",
    },
    livestreamHeading: "Prijenos svete mise uživo",
    units: {
      days: { one: "dan", few: "dana", other: "dana" },
      hours: { one: "sat", few: "sata", other: "sati" },
      minutes: { one: "minuta", few: "minute", other: "minuta" },
      seconds: { one: "sekunda", few: "sekunde", other: "sekundi" },
    },
    notYet: "Prijenos još nije dostupan",
    startsHere: "Započet će ovdje nešto prije početka mise.",
    startingSoon: "Prijenos uživo uskoro počinje",
    openStream: "Otvori prijenos u novom prozoru",
    thanksLead:
      "Hvala svima koji su slavili s nama i s Antonijom Salzano Acutis, u crkvi i putem prijenosa uživo!",
    recordingHeading: "Snimka svete mise",
    recording: "Pogledajte snimku",
    banner: {
      text: "U subotu, 21. studenoga, u 16 sati uživo prenosimo svetu misu, dijelom na hrvatskom jeziku, s majkom svetog Carla Acutisa.",
      link: "Prijenos uživo, ulaznice za kino i sve informacije",
    },
  },
};

export function formatDay(start: string, lang: LiveLang) {
  return new Date(start).toLocaleDateString(LIVE_TEXT[lang].locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Vienna",
  });
}

/** The poster's big date, split into weekday and day with month. */
export function formatDateParts(start: string, lang: LiveLang) {
  const date = new Date(start);
  const { locale } = LIVE_TEXT[lang];
  const timeZone = "Europe/Vienna";
  return {
    weekday: date.toLocaleDateString(locale, { weekday: "long", timeZone }),
    day: date.toLocaleDateString(locale, {
      day: "numeric",
      month: "long",
      timeZone,
    }),
  };
}

export function formatTime(iso: string, lang: LiveLang) {
  const time = new Date(iso).toLocaleTimeString(LIVE_TEXT[lang].locale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Europe/Vienna",
  });
  return time;
}

export function unitLabel(unit: Unit, value: number, lang: LiveLang) {
  const rule = new Intl.PluralRules(LIVE_TEXT[lang].locale).select(value);
  return unit[rule] ?? unit.other;
}
