import { Button, Link, Section, Text } from "@react-email/components";
import { EmailLayout } from "./components/layout";
import * as styles from "./styles";

interface NewsletterConfirmationProps {
  confirmUrl: string;
}

export const NewsletterConfirmation = ({
  confirmUrl = "https://emmaus.wien/newsletter/bestaetigen?token=example",
}: NewsletterConfirmationProps) => {
  return (
    <EmailLayout>
      <Text className="mail-heading" style={styles.h2}>
        Newsletter-Anmeldung bestätigen
      </Text>

      <Text className="mail-copy" style={styles.paragraph}>
        Nach der Bestätigung erhalten Sie regelmäßige Mitteilungen zum
        Gemeindeleben.
      </Text>

      <Text className="mail-copy" style={styles.paragraph}>
        Bitte bestätigen Sie Ihre E-Mail-Adresse, indem Sie auf den folgenden
        Button klicken:
      </Text>

      <Section style={{ textAlign: "center" as const, margin: "32px 0" }}>
        <Button
          style={{
            backgroundColor: "#3A7276",
            color: "#ffffff",
            padding: "12px 24px",
            borderRadius: "4px",
            textDecoration: "none",
            fontSize: "16px",
            fontWeight: "600",
          }}
          href={confirmUrl}
        >
          Newsletter abonnieren
        </Button>
      </Section>

      <Text
        style={{
          ...styles.paragraph,
          color: "#666666",
          fontSize: "14px",
        }}
      >
        Wenn Sie sich nicht für unseren Newsletter angemeldet haben, können Sie
        diese E-Mail ignorieren.
      </Text>

      <Text
        style={{
          ...styles.paragraph,
          marginTop: "32px",
          paddingTop: "16px",
          borderTop: "1px solid #dddddd",
          fontSize: "12px",
          color: "#999999",
        }}
      >
        Alternativ können Sie auch diesen Link kopieren und in Ihren Browser
        einfügen:
        <br />
        <Link href={confirmUrl} style={{ ...styles.link, fontSize: "12px" }}>
          {confirmUrl}
        </Link>
      </Text>
    </EmailLayout>
  );
};

export default NewsletterConfirmation;
