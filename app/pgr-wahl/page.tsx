import { Links } from "@/app/(shared)/Links";
import { ContentHero, SectionIntro, Timeline } from "@/components/ContentPage";
import Responsive from "@/components/Responsive";
import Site from "@/components/Site";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  CONTACT_MAIL,
  DATES,
  DOCUMENTS,
  ELECTION_BOARD,
  ELECTION_DAY,
  MAY_STAND,
  MAY_VOTE,
  MIN_CANDIDATES,
  PHOTOS,
  POSTAL_VOTE_UNTIL,
  PROPOSALS_UNTIL,
  SEATS,
} from "./content";

export const metadata: Metadata = {
  title: "Pfarrgemeinderatswahl 2027 | Pfarre Emmaus am Wienerberg",
  description: `Am ${ELECTION_DAY} wird der Pfarrgemeinderat der Pfarre Emmaus am Wienerberg neu gewählt. Informationen zur Wahl, zu Kandidaturen und zur Briefwahl.`,
  openGraph: {
    title: "Pfarrgemeinderatswahl 2027",
    description: `Am ${ELECTION_DAY} wählen wir den neuen Pfarrgemeinderat.`,
    type: "website",
    images: PHOTOS.congregation,
  },
};

const card =
  "rounded-xl border border-black/5 bg-white/70 shadow-sm backdrop-blur-sm";
const text = "mt-4 text-lg leading-relaxed text-pretty text-neutral-700";

function MailLink() {
  return (
    <a
      href={`mailto:${CONTACT_MAIL}`}
      className="text-emmaus font-semibold hover:underline"
    >
      {CONTACT_MAIL}
    </a>
  );
}

function PdfLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-emmaus mt-4 inline-flex items-center gap-1.5 font-semibold hover:underline"
    >
      {children} <ArrowRight className="size-4" />
    </a>
  );
}

function Conditions({ items }: { items: string[] }) {
  return (
    <ul className="mt-3 list-disc space-y-1 pl-6 text-lg leading-relaxed text-neutral-700">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export default function PgrWahlPage() {
  return (
    <Site responsive={false}>
      <ContentHero
        image={PHOTOS.illustration}
        imagePosition="78% center"
        title="PGR-Wahl 2027"
        subtitle={`Am ${ELECTION_DAY} wählen wir den neuen Pfarrgemeinderat.`}
      />
      <Responsive>
        <section className="pt-24 lg:pt-32">
          <SectionIntro title="Was gewählt wird">
            Am Sonntag, {ELECTION_DAY}, wird der Pfarrgemeinderat (PGR) unserer
            Pfarre neu gewählt. Der Pfarrgemeinderat ist ein gewähltes Gremium
            aus ehrenamtlichen Pfarrmitgliedern. Er unterstützt den Pfarrer in
            pastoralen Angelegenheiten, gestaltet das Gemeindeleben mit und
            vertritt die Anliegen der Gemeinde. Gewählt wird für die kommenden
            fünf Jahre.
          </SectionIntro>
          <p className={`max-w-2xl ${text}`}>
            In unserer Pfarre werden {SEATS} Mitglieder gewählt. Die Wahl
            erfolgt als Listenwahl: Auf der Liste stehen mindestens{" "}
            {MIN_CANDIDATES} Kandidatinnen und Kandidaten. Auf dem Stimmzettel
            kreuzen Sie höchstens {SEATS} Personen an.
          </p>
          <Link
            href={Links.Seite("gremien")}
            className="text-emmaus mt-4 inline-flex items-center gap-1.5 font-semibold hover:underline"
          >
            Der aktuelle Pfarrgemeinderat <ArrowRight className="size-4" />
          </Link>
          <div>
            <PdfLink href={DOCUMENTS.announcement}>
              Wahlkundmachung (PDF)
            </PdfLink>
          </div>
        </section>

        <section className="pt-24 lg:pt-32">
          <SectionIntro title="Wer wählen und kandidieren darf" />
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className={`p-6 lg:p-8 ${card}`}>
              <h3 className="text-2xl font-bold italic">Wählen</h3>
              <p className={text}>
                Wahlberechtigt sind alle Katholikinnen und Katholiken, die
              </p>
              <Conditions items={MAY_VOTE} />
              <p className={text}>
                Auch Kinder, die noch nicht wahlberechtigt sind, haben eine
                Stimme. Die Erziehungsberechtigten üben sie aus und vereinbaren,
                wer von ihnen für die Kinder wählt.
              </p>
            </div>
            <div className={`p-6 lg:p-8 ${card}`}>
              <h3 className="text-2xl font-bold italic">Kandidieren</h3>
              <p className={text}>
                Wählbar sind alle Katholikinnen und Katholiken, die
              </p>
              <Conditions items={MAY_STAND} />
              <PdfLink href={DOCUMENTS.consent}>
                Einverständniserklärung zur Kandidatur (PDF)
              </PdfLink>
            </div>
          </div>
          <PdfLink href={DOCUMENTS.rules}>
            Wahlordnung der Erzdiözese Wien (PDF)
          </PdfLink>
        </section>

        <section className="pt-24 lg:pt-32">
          <SectionIntro title="Mitmachen" />
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className={`p-6 lg:p-8 ${card}`}>
              <h3 className="text-2xl font-bold italic">
                Kandidatinnen und Kandidaten vorschlagen
              </h3>
              <p className={text}>
                Sie möchten selbst kandidieren oder kennen jemanden, der gut in
                den Pfarrgemeinderat passt? Jede wahlberechtigte Person der
                Pfarre kann bis {PROPOSALS_UNTIL} Kandidatinnen und Kandidaten
                vorschlagen: bei einem Mitglied des Wahlvorstands oder per
                E-Mail an <MailLink />.
              </p>
            </div>
            <div className={`p-6 lg:p-8 ${card}`}>
              <h3 className="text-2xl font-bold italic">Briefwahl</h3>
              <p className={text}>
                Wenn Sie nicht persönlich wählen können, fordern Sie bis{" "}
                {POSTAL_VOTE_UNTIL} die Unterlagen für die Briefwahl an:{" "}
                <MailLink />. Sie erhalten den Stimmzettel, ein Stimmkuvert, ein
                Rücksendekuvert und eine Anleitung. Das Rücksendekuvert muss vor
                Schließung des letzten Wahllokals beim Wahlvorstand einlangen:
                per Post, durch Abgabe in der Pfarre oder durch eine Person, die
                Sie damit beauftragen.
              </p>
              <PdfLink href={DOCUMENTS.postalVote}>
                Anleitung zur Briefwahl (PDF)
              </PdfLink>
            </div>
          </div>
        </section>

        <section className="pt-24 lg:pt-32">
          <SectionIntro title="Termine" />
          <Timeline events={DATES} />
        </section>

        <section className="pt-24 pb-24 lg:pt-32 lg:pb-32">
          <SectionIntro title="Wahlvorstand">
            Der Wahlvorstand bereitet die Wahl vor und führt sie durch.
          </SectionIntro>
          <div className={`mt-10 max-w-xl px-6 py-2 ${card}`}>
            <ul className="divide-y divide-black/5">
              {ELECTION_BOARD.map((member) => (
                <li
                  key={member.name}
                  className="flex items-baseline justify-between gap-4 py-2"
                >
                  <span className="font-semibold">{member.name}</span>
                  {"role" in member && (
                    <span className="text-sm text-neutral-500">
                      {member.role}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </Responsive>
    </Site>
  );
}
