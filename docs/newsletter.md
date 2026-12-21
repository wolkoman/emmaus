# Newsletter

Unter `/intern/newsletter` erlauben `weekly_editor` oder `newsletter_send` den Zugriff auf Entwürfe, Vorschau und Statistik. Nur ausdrücklich mit `newsletter_send` berechtigte Personen dürfen Testmails senden und den Versand starten oder fortsetzen. Die Versandberechtigung wird beim Aufruf und bei jeder Aktion direkt in PocketBase geprüft. Nach einer Änderung genügt es, die Seite neu zu laden. Die Newsletterverwaltung ist unabhängig vom Freigabeprozess im Monatsblatt-Editor. Der bisherige BCC-Versand entfällt. Alte Versandmarkierungen bleiben wirksam.

## Ausgaben

Jede Ausgabe hat einen internen Direktlink, zum Beispiel `/intern/newsletter/weihnachten-2026`. Der Link bleibt auch nach einer Umbenennung gültig. Das Öffnen eines Links löst keinen Versand aus.

- Über „Neue Ausgabe“ einen internen Titel eingeben und den Entwurf anlegen. Betreff, Vorschautext und HTML bearbeiten, Desktop- und Mobilansicht prüfen und ausdrücklich speichern. „KI-Auftrag mit Inhalt kopieren“ enthält Schreibregeln, HTML-Beispiele, die zuletzt abgeschlossene Ausgabe mit mindestens einer SMTP-Annahme als Stilbeispiel und den aktuellen Entwurf. Für ältere Versandmarkierungen wird das Beispiel aus dem Monatsblatt rekonstruiert und entsprechend gekennzeichnet. Die Kopie enthält die ursprünglichen Linkziele und keinen Abmeldefuß. Nur für die Weitergabe freigegebene Inhalte an externe Dienste geben.
- Das HTML beginnt mit einer Überschrift `<h1 data-subtitle="Untertitel">` mit optionalem `data-image`. Absätze, Links, Bilder, Listen und Termintabellen werden serverseitig in React Email neu aufgebaut. Logo, Layout und Abmeldung ergänzt die Vorlage. Eigene Styles und Skripte sind ausgeschlossen.
- Bestehende Vorlagen in `emails/one-time/` und Monatsblätter liefern den ersten Inhalt. Beim Speichern wird eine eigenständige Mailfassung abgelegt. Das gedruckte Monatsblatt bleibt unverändert. Ab Versandstart ist die Ausgabe schreibgeschützt.
- Monatsmitteilungen können vor Veröffentlichung geprüft und als Test verschickt werden. Der reguläre Versand setzt eine veröffentlichte Ausgabe voraus.
- Alle aktiven Abos erhalten die regelmäßigen Mitteilungen zum Gemeindeleben. Themenausgaben und Monatsblatt verwenden denselben Verteiler. Die Anmeldung erfordert weiter die E-Mail-Bestätigung.
- Beim Versandstart werden HTML, Text und aktive Abo-IDs in einer Transaktion gespeichert. Änderungen an Vorlagen oder der Empfängerzahl erfordern eine erneute Prüfung. Abmeldungen werden vor jeder Übergabe erneut geprüft. Neue Abos nach dem Start sind erst beim nächsten Newsletter dabei.

## Betrieb

1. PocketBase zusammen mit der Migration und dem Hook in `deploy/helm` ausrollen, danach die Website. Die privaten SQL-Tabellen liegen in der PocketBase-Datenbank. Alle Hook-Operationen erfordern die Superuser-Authentifizierung des Servers.
2. Test- und regulärer Versand sind standardmäßig gesperrt. Die Sperre betrifft keine Anmeldebestätigungen. Nur Vercel Production mit `NEWSLETTER_SEND_ENABLED=true` erlaubt den Versand. Zum Sperren in Doppler `prd` auf `false` setzen und die Website neu deployen.
3. „Jetzt versenden“ öffnet einen Dialog mit Betreff und Empfängerzahl. Erst „Versand bestätigen“ startet den Direktversand. Die Seite fordert jeweils bis zu fünf Einzelmails für diese Ausgabe an. Die Seite bis zum Abschluss geöffnet lassen. Bei einer Unterbrechung die Ausgabe erneut öffnen und „Versand fortsetzen“ wählen. Bereits bearbeitete Adressen werden übersprungen.

Die Statistik unterscheidet SMTP-Annahme, Fehler, übersprungene und unklare Übergaben. Nach einem Timeout oder einem abgebrochenen Prozess ist die Übergabe unklar. Hängende Aufträge wechseln beim Fortsetzen nach mindestens zehn Minuten auf „Unklar“. Es gibt keinen automatischen Neuversand. SMTP-Annahme ist kein Nachweis der Zustellung. Spätere Unzustellbarkeitsberichte werden nicht ausgewertet.

## Statistik

Jeder freigegebene redaktionelle Link erhält pro Kampagne eine identische URL für alle Empfänger. Gespeichert wird nur der Gesamtzähler pro Ziel. Mehrfachaufrufe und automatische Linkprüfungen können mitzählen. Keine Öffnungspixel oder persönlichen Klickverläufe. Normale Zugriffsprotokolle der Infrastruktur sind davon unabhängig. Die Weiterleitung benötigt den PocketBase-Hook auch nach Abschluss einer Ausgabe.

Der persönliche Abmeldelink enthält ein zufälliges Geheimnis im URL-Fragment. Erst eine bestätigte Aktion übermittelt es an den Server. Bei vollständiger Abmeldung werden das Abo und das Geheimnis gelöscht. Die Warteschlange entfernt die Abo-ID bei Abschluss jeder Einzelübergabe. Testmails nutzen die Originalziele und keinen persönlichen Abmeldelink.

## Isolierter Integrationstest

Nur für eine leere temporäre Instanz mit synthetischen Daten. Der Test importiert keinen SMTP-Transport.

```sh
docker run --rm -d --name emmaus-newsletter-check -p 127.0.0.1:18097:8090 \
  -v "$PWD/deploy/helm/pb_hooks:/pb_hooks:ro" \
  -v "$PWD/deploy/helm/pb_migrations:/pb_migrations:ro" \
  -e PB_ADMIN_EMAIL=admin@emmaus.local -e PB_ADMIN_PASSWORD=localonly123 \
  ghcr.io/muchobien/pocketbase:0.36.9 --hooksDir=/pb_hooks --migrationsDir=/pb_migrations
curl --retry 10 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:18097/api/health
node_modules/.bin/tsx scripts/test-newsletter.ts
docker stop emmaus-newsletter-check
```
