import { Section, Text } from "@react-email/components";
import { EmailLayout } from "./components/layout";
import * as styles from "./styles";

interface AlphaRegistrationNotificationProps {
  name: string;
  phone: string;
  mail: string;
  postal: string;
}

export const AlphaRegistrationNotification = ({
  name = "Max Mustermann",
  phone = "+43 123 456789",
  mail = "max@example.com",
  postal = "1100",
}: AlphaRegistrationNotificationProps) => {
  return (
    <EmailLayout>
      <Text className="mail-heading" style={styles.h2}>
        Neue Alpha-Kurs Anmeldung
      </Text>

      <Text className="mail-copy" style={styles.paragraph}>
        Es gibt eine neue Anmeldung für den Alpha-Kurs:
      </Text>

      <Section
        style={{
          ...styles.eventSection,
          marginTop: "20px",
          marginBottom: "20px",
        }}
      >
        <Text style={{ ...styles.paragraph, margin: "8px 0" }}>
          <strong>Name:</strong> {name}
        </Text>

        <Text style={{ ...styles.paragraph, margin: "8px 0" }}>
          <strong>Telefonnummer:</strong> {phone}
        </Text>

        <Text style={{ ...styles.paragraph, margin: "8px 0" }}>
          <strong>E-Mail:</strong>{" "}
          <a href={`mailto:${mail}`} style={styles.link}>
            {mail}
          </a>
        </Text>

        <Text style={{ ...styles.paragraph, margin: "8px 0" }}>
          <strong>Postleitzahl:</strong> {postal}
        </Text>
      </Section>

      <Text className="mail-copy" style={styles.paragraph}>
        Bitte kontaktieren Sie die Person, um weitere Details zum Alpha-Kurs zu
        besprechen.
      </Text>

      <Text className="mail-copy" style={styles.paragraph}>
        Mit freundlichen Grüßen
        <br />
        Pfarre Emmaus am Wienerberg Anmeldesystem
      </Text>
    </EmailLayout>
  );
};

export default AlphaRegistrationNotification;
