import { PHOTOS as GESCHICHTE_PHOTOS } from "@/app/geschichte/content";

export const PHOTOS = {
  congregation: GESCHICHTE_PHOTOS.congregation,
  illustration: "/pgr-wahl/hero.svg",
};

export const ELECTION_DAY = "7. März 2027";
export const SEATS = 5;
export const MIN_CANDIDATES = 8;
export const CONTACT_MAIL = "wahl@emmaus.wien";
const asset = (record: string, file: string) =>
  `https://db.emmaus.wien/api/files/content_assets/${record}/${file}.pdf`;

// Uploaded with docs/pgr-wahl/upload.mjs, which prints the new file names.
export const DOCUMENTS = {
  announcement: asset(
    "5p8z8w5atpzyxwl",
    "wahlkundmachung_pgr_wahl_2027_4gdos92hxk",
  ),
  consent: asset(
    "l6xjckoy350ur8d",
    "einverstaendniserklaerung_kandidatur_pgr_wahl_2027_mf11gjmolv",
  ),
  postalVote: asset(
    "h4zv5zqrsc82dlj",
    "edw_pgr_2027_briefwahl_anleitung_v2026_1_wm2jeluc19",
  ),
  rules: asset(
    "aee1d6jw9d3ig4o",
    "edw_pgr_wahlordnung_2026_fuer_wahl_2027_mdkumdvu2i",
  ),
};

export const PROPOSALS_UNTIL = "24. Jänner 2027";
export const POSTAL_VOTE_UNTIL = "21. Februar 2027";

export const DATES = [
  {
    date: "10.01.2027",
    text: "Informationstreffen zur Pfarrgemeinderatswahl um 11:00 Uhr, nach der Heiligen Messe",
  },
  {
    date: "24.01.2027",
    text: "Letzter Tag, um Kandidatinnen und Kandidaten vorzuschlagen",
  },
  {
    date: "14.02.2027",
    text: "Bis dahin geben wir die Wahlzeiten und Wahlorte bekannt und stellen die Kandidatinnen und Kandidaten vor",
  },
  {
    date: "21.02.2027",
    text: "Letzter Tag, um die Unterlagen für die Briefwahl anzufordern",
  },
  { date: "07.03.2027", text: "Wahl des Pfarrgemeinderats" },
];

/** Wahlordnung der Erzdiözese Wien 2026, 1.1 and 1.3. */
export const MAY_VOTE = [
  "am Wahltag das 16. Lebensjahr vollendet haben oder jünger sind, aber das Sakrament der Firmung bereits empfangen haben,",
  "am Wahltag einen Wohnsitz im Pfarrgebiet haben oder regelmäßig am Leben der Pfarre teilnehmen",
  "und nicht aus der Katholischen Kirche ausgetreten sind.",
];

export const MAY_STAND = [
  "am Wahltag das 16. Lebensjahr vollendet haben,",
  "einen Wohnsitz im Pfarrgebiet haben oder regelmäßig am Leben der Pfarre teilnehmen,",
  "den Glauben der Kirche bekennen und nicht aus der Katholischen Kirche ausgetreten sind,",
  "bereit sind, die Aufgaben und Pflichten des Pfarrgemeinderats zu erfüllen,",
  "und ihrer Kandidatur schriftlich zugestimmt haben.",
];

export const ELECTION_BOARD = [
  { name: "Manuel Wolkowitsch", role: "Vorsitzender" },
  { name: "Pfarrer Zvonko Brezovski" },
  { name: "Sabine Staudinger" },
  { name: "Michael Radisic" },
  { name: "Stephan Marban (Bestellung ausstehend)" },
] satisfies { name: string; role?: string }[];
