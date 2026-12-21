"use client";
import { useEffect, useState } from "react";
import { pollPdfRender } from "@/domain/render/render-actions";
import { draftPdf, fetchMonthlyPublication } from "./actions";
import { useMonthlyEditorStore } from "./store";
import { MENUBAR_TRIGGER } from "./IssueMenu";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { MonthlyLayout } from "../poster";
import { PiFilePdf } from "react-icons/pi";

type Info = Awaited<ReturnType<typeof fetchMonthlyPublication>>;
type Publication = ReturnType<typeof usePublication>;
const labels = { flyer: "Flyer", poster: "Plakat", insert: "Einlage" };

function describe(info: Info | undefined) {
  if (info === undefined) return "Freigabe wird geprüft …";
  if (info?.approvedAt) {
    if (info.current)
      return (
        "Freigegeben · Veröffentlicht am " +
        new Date(info.publishedAt).toLocaleString("de-AT", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Europe/Vienna",
        })
      );
    if (info.rendering) return "Freigegeben · PDFs werden erstellt …";
    return "Freigegeben · Bitte erneut speichern, um die PDFs zu erstellen.";
  }
  if (info?.pending)
    return (
      "Freigabe angefragt am " +
      new Date(info.requestedAt).toLocaleDateString("de-AT", {
        timeZone: "Europe/Vienna",
      })
    );
  if (info?.requestedAt) return "Freigabelink abgelaufen";
  return "Nicht freigegeben";
}

export function usePublication() {
  const store = useMonthlyEditorStore();
  const name = store.name;
  const [info, setInfo] = useState<Info>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [download, setDownload] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!name || busy) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      let delay = 30000;
      try {
        const next = await fetchMonthlyPublication(name);
        if (active) {
          setInfo(next);
          if (next?.approvedAt) {
            setDownload("");
            setMessage((previous) =>
              previous === "Anfrage an Zvonko gesendet." ? "" : previous,
            );
          }
          setFailed(false);
          if (next?.rendering) delay = 3000;
        }
      } catch {
        if (active) setFailed(true);
      }
      if (active) timer = setTimeout(refresh, delay);
    }
    void refresh();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [name, busy]);
  useEffect(() => {
    setMessage("");
    setInfo(undefined);
    setDownload("");
    setFailed(false);
    setBusy(false);
  }, [name]);

  async function save(request = false) {
    if (!name || busy) return;
    setBusy(true);
    setMessage("");
    setDownload("");
    try {
      const result = await store.save(request);
      if (useMonthlyEditorStore.getState().name !== name) return;

      setMessage(
        {
          saved: "Gespeichert.",
          requested: "Anfrage an Zvonko gesendet.",
          mailError:
            "Gespeichert. Die Anfrage konnte nicht bestätigt werden. Bitte prüfen Sie den Freigabestatus.",
          renderError:
            "Gespeichert. Die PDFs konnten nicht erstellt werden. Bitte erneut speichern.",
          rendering: "",
        }[result],
      );
    } catch {
      setMessage(
        "Speichern konnte nicht bestätigt werden. Bitte versuchen Sie es erneut.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function pdf(layout: MonthlyLayout) {
    if (!info || busy) return;
    if (info.approvedAt) {
      if (info[layout]) window.open(info[layout], "_blank", "noopener");
      return;
    }
    setBusy(true);
    setMessage("PDF wird erstellt …");
    setDownload("");
    try {
      const id = await draftPdf(name, layout);
      for (let i = 0; i < 80; i++) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
        if (useMonthlyEditorStore.getState().name !== name) return;
        const record = await pollPdfRender(id);
        if (record.status === "error") break;
        if (record.status === "done") {
          setDownload(record.pdfUrl);
          setMessage("");
          return;
        }
      }
      throw Error();
    } catch {
      setMessage(
        "PDF konnte nicht erstellt werden. Bitte den Entwurf speichern und erneut versuchen.",
      );
    } finally {
      setBusy(false);
    }
  }
  return {
    info,
    busy: busy || store.loading,
    message,
    download,
    failed,
    save,
    pdf,
    name,
  };
}

export function PublishMenu({ publication: p }: { publication: Publication }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={!p.info || p.busy}
        render={<button className={MENUBAR_TRIGGER} />}
      >
        PDF
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {(["flyer", "poster", "insert"] as const).map((layout) => {
          if (layout === "insert" && !p.info?.withInsert) return null;
          return (
            <DropdownMenuItem
              key={layout}
              disabled={!!p.info?.approvedAt && !p.info[layout]}
              onClick={() => p.pdf(layout)}
            >
              <PiFilePdf />
              {labels[layout]}{" "}
              {p.info?.approvedAt ? "öffnen" : "als Entwurfs-PDF erstellen"}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SaveButton({ publication: p }: { publication: Publication }) {
  return (
    <Button
      size="sm"
      disabled={!p.name || p.busy || p.info === undefined}
      onClick={() => p.save()}
    >
      Speichern
    </Button>
  );
}

export function PublicationStatus({
  publication: p,
}: {
  publication: Publication;
}) {
  const [open, setOpen] = useState(false);
  if (!p.name) return null;
  const canRequest =
    p.info !== undefined &&
    !p.info?.approvedAt &&
    !p.info?.pending &&
    !p.failed;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-white px-4 py-2 text-sm print:hidden">
      <div role="status" className="flex flex-wrap items-center gap-3">
        <strong>
          {p.failed ? "Freigabestatus nicht verfügbar" : describe(p.info)}
        </strong>
        {p.message && <span>{p.message}</span>}
        {p.download && (
          <a
            href={p.download}
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            Entwurfs-PDF öffnen
          </a>
        )}
      </div>
      {canRequest && (
        <Button
          size="sm"
          variant="outline"
          disabled={p.busy}
          onClick={() => setOpen(true)}
        >
          Freigabe ansuchen
        </Button>
      )}
      <Dialog open={open && canRequest} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Freigabe für {p.name} ansuchen?</DialogTitle>
            <DialogDescription>
              Der Pfarrer muss das gesamte Monatsblatt einmal freigeben. Wir
              speichern den aktuellen Stand und schicken Pfarrer Zvonko
              Brezovski per E-Mail einen persönlichen Link zur Vorschau. Der
              Link gilt sieben Tage.
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm">
            Bis zur Freigabe erscheinen die PDFs nicht auf der Website und
            tragen das Wasserzeichen „NICHT FREIGEGEBEN“. Danach aktualisiert
            jedes Speichern die öffentliche Ausgabe ohne weitere Freigabe.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Abbrechen
            </Button>
            <Button
              disabled={p.busy || !canRequest}
              onClick={() => {
                setOpen(false);
                void p.save(true);
              }}
            >
              Anfrage senden
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
