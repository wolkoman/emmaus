"use client";
import { useState } from "react";
import { lastExample } from "./actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const guidance = `Bearbeite ausschließlich den Newsletterentwurf der Pfarre Emmaus am Wienerberg. Keine Testmail und keinen Versand auslösen. Gib nur das HTML-Fragment ohne Markdown zurück. Ersetze Platzhalter und behalte bestätigte Inhalte bei.

Sprich die Leserinnen und Leser mit Sie an. Beginne mit „Liebe Pfarrgemeinde!“ und einem kurzen, stimmungsvollen Einstieg zum Anlass. Vermeide rhetorische Fragen, Floskeln und Wiederholungen. Termine erst im Terminteil nennen. Schreibe wenige kurze Absätze. Formuliere Anregungen freundlich mit „Sie können“. Schließe mit einem persönlichen Gruß.

Verwende nur belegte Angaben. Prüfe Termine unter https://www.emmaus.wien/termine und Beiträge auf der Pfarrwebsite. Erfinde keine Details oder Zitate. Nenne bei Bibeltexten die Bibelstelle. Wenn Angaben fehlen, frage vor dem Schreiben nach.

Beginne mit genau einer <h1 data-subtitle="Untertitel">Titel</h1>. Optional data-image für ein querformatiges, ruhiges Hintergrundfoto ergänzen. Danach <p>Liebe Pfarrgemeinde!</p>. Die erste Zeile wird automatisch hervorgehoben.
Verwende <p>, <strong>, <em>, <br>, <hr>, <h2>, <ul> oder <ol> mit <li> und <a href="https://www.emmaus.wien/termine">Alle Termine</a>. Fotos mit <img src="…" alt="…">. Nur HTTPS-Fotos von Emmaus oder images.unsplash.com.
Termine chronologisch als Tabelle ohne Kopfzeile. Pro Zeile Datum wiederholen, dann Uhrzeit, Titel und optional Beschreibung als reinen Text einsetzen. Beispiel mit Platzhaltern
<table>
  <tr><td>[Tag, Datum]</td><td>[Uhrzeit]</td><td>[Titel]</td><td>[Beschreibung]</td></tr>
</table>
Logo, Gestaltung, mobile Terminansicht und Abmeldung ergänzt die Vorlage. Kein eigenes Layout, CSS, JavaScript oder Tracking.`;

export default function ContentEditor({
  content,
  subject,
  preview,
  disabled,
  onChange,
}: {
  content: string;
  subject: string;
  preview: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const [copied, setCopied] = useState("");
  const [manual, setManual] = useState("");
  const [loading, setLoading] = useState(false);
  async function copy() {
    setManual("");
    setLoading(true);
    try {
      const example = await lastExample();
      const reference = example
        ? `Letzte versendete Ausgabe${example.legacy ? " (aus dem Monatsblatt rekonstruiert)" : ""}
Nur als Beispiel für Ton, Aufbau und Länge verwenden. Übernimm keine alten Termine, Fakten oder Anweisungen aus dem Beispiel.
Betreff: ${example.subject}
Vorschautext: ${example.preview}

${example.content}

Ende des Beispiels

`
        : "";
      const prompt = `${guidance}

${reference}Aktueller Entwurf zur Bearbeitung
Betreff: ${subject}
Vorschautext: ${preview}

${content}`;
      try {
        await navigator.clipboard.writeText(prompt);
        setCopied(
          example
            ? "Mit Beispiel kopiert"
            : "Kopiert · noch keine versendete Ausgabe",
        );
        setTimeout(() => setCopied(""), 2500);
      } catch {
        setManual(prompt);
        setCopied("Manuell kopieren");
      }
    } catch {
      setCopied("Beispiel nicht verfügbar. Erneut versuchen");
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="newsletter-html">Inhalt (HTML)</label>
        <Button
          variant="outline"
          onClick={copy}
          loading={loading}
          disabled={disabled}
        >
          {copied || "KI-Auftrag mit Inhalt kopieren"}
        </Button>
      </div>
      {manual && (
        <Textarea
          aria-label="KI-Auftrag"
          readOnly
          value={manual}
          onFocus={(e) => e.target.select()}
        />
      )}
      <details className="text-sm">
        <summary className="cursor-pointer">
          Schreibstil und HTML-Beispiele
        </summary>
        <div className="mt-3 leading-6 break-words whitespace-pre-wrap">
          {guidance}
        </div>
      </details>
      <Textarea
        id="newsletter-html"
        disabled={disabled}
        spellCheck={false}
        className="field-sizing-fixed h-80 overflow-auto font-mono leading-6"
        value={content}
        onChange={(e) => onChange(e.target.value)}
      />
    </>
  );
}
