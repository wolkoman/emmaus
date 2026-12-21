import { Heading, Hr, Link, Section, Text } from "@react-email/components";
import * as React from "react";
import { EmailLayout } from "../components/layout";
import { NewsletterEvents } from "../components/newsletter-events";
import * as styles from "../styles";

const christmas = [
  {
    date: "Do., 24.12.",
    time: "16:00",
    summary: "Krippenandacht",
    description: "mit Krippenspiel für Groß und Klein",
  },
  {
    date: "Do., 24.12.",
    time: "17:00",
    summary: "Heilige Messe",
  },
  {
    date: "Fr., 25.12.",
    time: "00:00",
    summary: "Christmette",
    description: "Danach nettes Beisammensein mit Punsch im Pfarrsaal.",
  },
  { date: "Fr., 25.12.", time: "10:00", summary: "Hochamt am Christtag" },
  {
    date: "Sa., 26.12.",
    time: "10:00",
    summary: "Heilige Messe am Stefanitag",
  },
  { date: "So., 27.12.", time: "10:00", summary: "Sonntagsmesse" },
];

function Article({
  title,
  children,
}: React.PropsWithChildren<{ title: string }>) {
  return (
    <Section>
      <Hr style={styles.divider} />
      <Section style={styles.articleSection}>
        <Heading
          as="h2"
          style={{
            ...styles.articleTitle,
            fontSize: "18px",
            lineHeight: "22px",
          }}
        >
          {title}
        </Heading>
        {children}
      </Section>
    </Section>
  );
}

export const defaultPreview =
  "Krippenandacht um 16 Uhr, Christmette um Mitternacht und drei Lieder für den Heiligen Abend zu Hause.";

export default function ChristmasNewsletter({
  preview = defaultPreview,
}: { preview?: string } = {}) {
  return (
    <EmailLayout
      newsletter
      preview={preview}
      header={{
        backgroundImage:
          "https://images.unsplash.com/photo-1638469725082-a602e6edf25e?auto=format&w=1200&q=80",
        title: "Gesegnete Weihnachten!",
        subtitle: "Das Hochfest der Geburt des Herrn 2026 in Emmaus",
      }}
    >
      <Text className="mail-copy" style={styles.greeting}>
        Liebe Pfarrgemeinde!
      </Text>
      <Text className="mail-copy" style={styles.paragraph}>
        Mitten in der Nacht wird es hell auf den Feldern vor Betlehem. Und die
        Ersten, die von der Geburt Jesu erfahren, sind Hirten, die bei ihren
        Schafen Wache halten.
      </Text>
      <Text className="mail-copy" style={styles.paragraph}>
        „Ich verkünde euch eine große Freude“, sagt der Engel. Diese Freude gilt
        auch uns, hier am Wienerberg. Und wie schön, dass wir sie zu Weihnachten
        miteinander teilen dürfen!
      </Text>
      <Article title="Gottesdienste zu Weihnachten">
        <NewsletterEvents events={christmas} />
        <Text className="mail-copy" style={styles.paragraph}>
          <Link href="https://www.emmaus.wien/termine" style={styles.link}>
            Alle Termine und aktuelle Änderungen
          </Link>
        </Text>
      </Article>
      <Article title="Den Heiligen Abend zu Hause feiern">
        <Text className="mail-copy" style={styles.paragraph}>
          Hier finden Sie ein paar Anregungen für den Heiligen Abend, ob Sie
          allein feiern oder mit anderen. Bei Kerzenschein können Sie zum
          Auftakt <strong>„Ihr Kinderlein, kommet“</strong> singen oder hören.
        </Text>
        <Text className="mail-copy" style={styles.paragraph}>
          Im{" "}
          <Link
            style={styles.link}
            href="https://www.emmaus.wien/artikel/yks6s2vw60qljd2/das-weihnachtsevangelium"
          >
            Weihnachtsevangelium nach Lukas (Lk 2,1–20)
          </Link>{" "}
          hören die Hirten mitten in der Nacht die Botschaft des Engels:{" "}
          <em>„Heute ist euch in der Stadt Davids der Retter geboren“</em> (Lk
          2,11). Nach dem Lied <strong>„Zu Betlehem geboren“</strong> ist Zeit
          für einen Moment der Stille. An wen denken Sie heute besonders?
        </Text>
        <Text className="mail-copy" style={styles.paragraph}>
          <strong>Gebet</strong>
          <br />
          Jesus, du bist als Kind in die Welt gekommen. Bleib heute Abend bei
          uns und bei allen, die wir vermissen. Zeig uns, wer sich über einen
          Anruf oder einen Besuch von uns freuen würde. Schenke unserer Welt
          deinen Frieden. Amen.
        </Text>
        <Text className="mail-copy" style={styles.paragraph}>
          Zum Abschluss passt <strong>„Stille Nacht, heilige Nacht“</strong>.
        </Text>
      </Article>
      <Article title="Eine Einladung, die alles verändert">
        <Text className="mail-copy" style={styles.paragraph}>
          Für wen decken wir den Tisch? Und welchen Platz hat Jesus selbst bei
          unserem Fest? Unser Weihnachtsbeitrag lädt dazu ein, diese Frage mit
          in den Heiligen Abend zu nehmen.
        </Text>
        <Link
          style={styles.link}
          href="https://www.emmaus.wien/artikel/j4h5t05gchziozl/eine-einladung-die-alles-veraendert"
        >
          Weihnachtsbeitrag lesen
        </Link>
      </Article>
      <Hr style={styles.divider} />
      <Text className="mail-copy" style={styles.paragraph}>
        Danke allen, die mit den Kindern proben, die Kirche schmücken,
        musizieren und nach der Feier noch bleiben, bis alles wieder an seinem
        Platz ist.
      </Text>
      <Text className="mail-copy" style={styles.paragraph}>
        Wir wünschen Ihnen und Ihren Lieben ein frohes und gesegnetes
        Weihnachtsfest!
      </Text>
      <Text className="mail-copy" style={styles.paragraph}>
        Herzliche Grüße vom Wienerberg
        <br />
        <strong>Ihre Pfarre Emmaus am Wienerberg</strong>
      </Text>
    </EmailLayout>
  );
}
