import * as React from "react";
import { Button, Section, Text } from "@react-email/components";
import { EmailLayout } from "./components/layout";
import * as styles from "./styles";

export default function MonthlyApproval({
  name = "Jänner 2027",
  link = "https://www.emmaus.wien/monatsblatt/freigabe",
  insert = false,
}: {
  name?: string;
  link?: string;
  insert?: boolean;
}) {
  return (
    <EmailLayout preview={"Bitte um Freigabe des Monatsblatts für " + name}>
      <Text style={styles.h2}>Monatsblatt {name}</Text>
      <Text style={styles.greeting}>Lieber Zvonko,</Text>
      <Text style={styles.paragraph}>
        bitte prüfe{" "}
        {insert
          ? "den Flyer, das Plakat und die Einlage"
          : "den Flyer und das Plakat"}{" "}
        für {name}. Wenn alles passt, klicke unter der Vorschau auf „Monatsblatt
        freigeben“.
      </Text>
      <Section style={styles.buttonSection}>
        <Button href={link} style={styles.button}>
          Vorschau öffnen
        </Button>
      </Section>
      <Text style={styles.paragraph}>
        Die Freigabe gilt für die gesamte Ausgabe. Spätere Korrekturen der
        Redaktion werden beim Speichern direkt veröffentlicht.
      </Text>
      <Text style={styles.paragraph}>
        Dein persönlicher Link ist sieben Tage gültig und funktioniert ohne
        Anmeldung. Bitte leite ihn nicht weiter.
      </Text>
      <Text style={styles.paragraph}>
        Vielen Dank und herzliche Grüße
        <br />
        Deine Monatsblatt-Redaktion
      </Text>
    </EmailLayout>
  );
}
