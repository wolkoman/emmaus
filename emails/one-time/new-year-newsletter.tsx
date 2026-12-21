import { Heading, Hr, Link, Text } from "@react-email/components";
import * as React from "react";
import { EmailLayout } from "../components/layout";
import { NewsletterEvents } from "../components/newsletter-events";
import * as styles from "../styles";

const newYear = [
  { date: "Do., 31.12.", time: "18:00", summary: "Jahresabschlussmesse" },
  { date: "Fr., 1.1.", time: "18:00", summary: "Heilige Messe zu Neujahr" },
  { date: "So., 3.1.", time: "10:00", summary: "Sonntagsmesse" },
  {
    date: "So., 3.1.",
    time: "15:00",
    summary: "Familiennachmittag",
    description: "Die Heiligen Drei Könige und das Licht",
  },
  { date: "Mi., 6.1.", time: "10:00", summary: "Sternsingermesse" },
];

export const defaultPreview =
  "Jahresabschlussmesse am 31. Dezember um 18 Uhr und die ersten Termine im Jänner.";

export default function NewYearNewsletter({
  preview = defaultPreview,
}: { preview?: string } = {}) {
  return (
    <EmailLayout
      newsletter
      preview={preview}
      header={{
        backgroundImage:
          "https://images.unsplash.com/photo-1783903509556-a1b3fcf45f73?auto=format&w=1200&q=80",
        title: "Gottes Segen für 2027!",
        subtitle: "Jahreswechsel in Emmaus",
      }}
    >
      <Text className="mail-copy" style={styles.greeting}>
        Liebe Pfarrgemeinde!
      </Text>
      <Text className="mail-copy" style={styles.paragraph}>
        Wenn um Mitternacht die Pummerin läutet, wünschen wir einander ein gutes
        neues Jahr. In diesen ersten Minuten gehen viele gute Wünsche quer durch
        Wien und weit darüber hinaus.
      </Text>
      <Text className="mail-copy" style={styles.paragraph}>
        Einen Wunsch aus der Bibel möchten wir Ihnen mit ins neue Jahr geben:{" "}
        <em>„Der Herr segne dich und behüte dich.“</em> (Num 6,24)
      </Text>
      <Hr style={styles.divider} />
      <Heading as="h2" style={styles.articleTitle}>
        Zum Jahreswechsel und zu Dreikönig
      </Heading>
      <NewsletterEvents events={newYear} />
      <Text className="mail-copy" style={styles.paragraph}>
        <Link href="https://www.emmaus.wien/termine" style={styles.link}>
          Alle Termine und aktuelle Änderungen
        </Link>
      </Text>

      <Hr style={styles.divider} />
      <Text className="mail-copy" style={styles.paragraph}>
        Danke für die Zeit, die Sie uns und einander in Emmaus geschenkt haben.
        Wir freuen uns auf viele Begegnungen mit Ihnen im neuen Jahr und
        wünschen Ihnen und Ihren Lieben ein gesegnetes Jahr 2027!
      </Text>
      <Text className="mail-copy" style={styles.paragraph}>
        Herzliche Grüße vom Wienerberg
        <br />
        <strong>Ihre Pfarre Emmaus am Wienerberg</strong>
      </Text>
    </EmailLayout>
  );
}
