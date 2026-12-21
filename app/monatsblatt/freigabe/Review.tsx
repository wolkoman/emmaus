"use client";
import { useEffect, useRef, useState } from "react";
import {
  AppCard,
  PageHeading,
  SectionHeading,
} from "@/components/intern/AppUI";
import { Button } from "@/components/ui/button";
import { previewIssue, approveIssue } from "./actions";

type Issue = NonNullable<Awaited<ReturnType<typeof previewIssue>>>;
function Sheet({
  layout,
  onReady,
}: {
  layout: Issue["layouts"][number];
  onReady: (ready: boolean) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, resize] = useState(0);
  const width = (layout.widthMm * 96) / 25.4;
  const height = (layout.heightMm * layout.pages * 96) / 25.4;
  useEffect(() => {
    const observer = new ResizeObserver(([box]) =>
      resize(box.contentRect.width / width),
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [width]);
  return (
    <AppCard className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 p-4">
        <SectionHeading title={layout.title} />
        <a
          href={layout.path}
          target="_blank"
          rel="noreferrer"
          className="text-sm underline"
        >
          In Originalgröße öffnen
        </a>
      </div>
      <div
        ref={ref}
        className="overflow-hidden border-t"
        style={{ height: Math.ceil(height * scale) }}
      >
        <iframe
          onLoad={async (e) => {
            const frame = e.currentTarget;
            const doc = frame.contentDocument;
            if (!doc) return onReady(false);
            await doc.fonts.ready;
            for (let i = 0; i < 100; i++) {
              if (!frame.isConnected || frame.contentDocument !== doc) return;
              if (
                doc.querySelectorAll('[data-monthly-sheet="draft"]').length ===
                  layout.pages &&
                !doc.querySelector("[data-print-waiting]")
              )
                return onReady(true);
              await new Promise((resolve) => setTimeout(resolve, 150));
            }
            onReady(false);
          }}
          title={layout.title}
          src={layout.path}
          referrerPolicy="no-referrer"
          style={{
            border: 0,
            width: Math.ceil(width) + 1,
            height: Math.ceil(height) + 2,
            transformOrigin: "top left",
            transform: "scale(" + scale + ")",
          }}
        />
      </div>
    </AppCard>
  );
}
const messages = {
  invalid:
    "Dieser Link ist abgelaufen, ungültig oder die Ausgabe wurde bereits freigegeben.",
  changed:
    "Die Redaktion hat das Monatsblatt geändert. Bitte laden Sie die aktuelle Vorschau und prüfen Sie diese erneut.",
  approved:
    "Vielen Dank, Zvonko! Das Monatsblatt ist freigegeben. Die PDFs werden jetzt erstellt. Sie können diese Seite schließen.",
  retry:
    "Die Freigabe wurde gespeichert. Die PDFs konnten nicht gestartet werden. Die Redaktion kann die Erstellung durch erneutes Speichern starten.",
  error:
    "Der aktuelle Stand konnte nicht bestätigt werden. Bitte laden Sie die Vorschau erneut.",
};
export default function Review() {
  const [issue, setIssue] = useState<Issue>();
  const [state, setState] = useState<
    "loading" | "ready" | "working" | keyof typeof messages
  >("loading");
  const key = useRef("");
  const [ready, setReady] = useState<Record<string, boolean>>({});
  useEffect(() => {
    key.current = window.location.hash.slice(1);
    let active = true;
    previewIssue(key.current)
      .then((r) => {
        if (!active) return;
        if (r) setIssue(r);
        setState(r ? "ready" : "invalid");
      })
      .catch(() => {
        if (active) setState("error");
      });
    return () => {
      active = false;
    };
  }, []);
  if (state === "loading") return <p>Vorschau wird geladen …</p>;
  if (state !== "ready" && state !== "working")
    return (
      <AppCard className="space-y-4 p-5">
        <p role="status">{messages[state]}</p>
        {(state === "changed" || state === "error") && (
          <Button onClick={() => location.reload()}>Vorschau neu laden</Button>
        )}
      </AppCard>
    );
  if (!issue) return null;
  const complete = issue.layouts.every((l) => ready[l.title]);
  const missing = issue.layouts.some((l) => ready[l.title] === false);
  return (
    <>
      <PageHeading
        title={"Monatsblatt " + issue.name}
        description="Bitte prüfen Sie alle Druckansichten. Die Freigabe gilt für die gesamte Ausgabe."
      />
      {issue.layouts.map((layout) => (
        <Sheet
          layout={layout}
          key={layout.title}
          onReady={(ok) => setReady((old) => ({ ...old, [layout.title]: ok }))}
        />
      ))}
      <AppCard className="space-y-4 p-5">
        <p>
          Mit der Freigabe wird die Ausgabe für den vorgesehenen Zeitraum
          veröffentlicht. Spätere Änderungen der Redaktion werden beim Speichern
          direkt übernommen.
        </p>
        {missing ? (
          <p role="alert">
            Die Vorschau ist unvollständig.{" "}
            <button className="underline" onClick={() => location.reload()}>
              Vorschau neu laden
            </button>
          </p>
        ) : (
          !complete && <p role="status">Die Druckansichten werden geladen …</p>
        )}
        <Button
          disabled={!complete}
          loading={state === "working"}
          onClick={async () => {
            setState("working");
            try {
              setState(await approveIssue(key.current, issue.version));
            } catch {
              setState("error");
            }
          }}
        >
          Monatsblatt freigeben
        </Button>
      </AppCard>
    </>
  );
}
