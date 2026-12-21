import {
  Body,
  Container,
  Head,
  Html,
  Preview,
  Section,
} from "@react-email/components";
import * as React from "react";
import { EmailFooter, EmailImageHeader, EmailLogoHeader } from "./common";
import * as styles from "../styles";

interface EmailLayoutProps {
  children: React.ReactNode;
  preview?: string;
  newsletter?: boolean;
  header?: React.ComponentProps<typeof EmailImageHeader>;
}

export function EmailLayout({
  children,
  preview,
  header,
  newsletter,
}: EmailLayoutProps) {
  return (
    <Html lang="de-AT">
      <Head>
        <style>{`
          @media only screen and (max-width: 600px) {
            body { margin: 0 !important; }
            .mail-container { padding: 0 !important; table-layout: fixed; }
            .mail-logo, .mail-footer { padding: 16px 18px !important; }
            .mail-header { padding: 46px 18px !important; }
            .mail-header td { padding: 0 !important; }
            .mail-header h1 { font-size: 24px !important; line-height: 28px !important; margin: 0 0 8px !important; }
            .mail-header p { font-size: 16px !important; line-height: 22px !important; margin: 0 !important; text-wrap: balance; }
            .letter { padding: 22px 18px !important; overflow-wrap: anywhere; }
            .mail-copy, .mail-article p { font-size: 16px !important; line-height: 24px !important; }
            .letter hr { margin: 22px 0 !important; }
            .letter h2, .mail-heading { text-wrap: balance; }
            .events, .events tbody, .events tr, .event-day { display: block !important; }
            .event-day { color: ${styles.colors.primary} !important; font-weight: bold; padding: 12px 0 2px !important; }
            .event-repeat { display: none !important; }
            .event-time, .event-info { display: inline-block !important; padding: 4px 0 !important; }
            .event-time { width: 56px; font-weight: bold; }
            .event-info { width: calc(100% - 58px); }
            .event-note { font-size: 14px !important; line-height: 20px !important; }
          }
        `}</style>
      </Head>
      {preview && <Preview>{preview}</Preview>}
      <Body style={header ? styles.main : { ...styles.main, margin: "20px 0" }}>
        <Container className="mail-container" style={styles.container}>
          {header ? <EmailImageHeader {...header} /> : <EmailLogoHeader />}
          <Section className="letter" style={styles.contentSection}>
            {children}
          </Section>
        </Container>
        <EmailFooter
          newsletter={newsletter}
          containerWidth={header ? "680px" : "600px"}
        />
      </Body>
    </Html>
  );
}
