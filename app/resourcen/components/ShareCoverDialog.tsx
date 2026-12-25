"use client";

import { apiUrl, FileInfo } from "@/app/(shared)/ResourceAPI";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Check, Image as ImageIcon } from "lucide-react";
import { useState } from "react";
import { setShareCover } from "../actions/setShareCover";
import { previewCover } from "../previewCover";

/** Chooses the photo that link previews of a shared gallery show. */
export function ShareCoverDialog(props: {
  shareId: string;
  files: FileInfo[];
  /** Filename of the chosen cover, if one was chosen. */
  cover?: string;
}) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(props.cover);
  const [selected, setSelected] = useState(props.cover);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string>();

  const current = previewCover(props.files, selected);
  if (!current) return null;

  const handleOpenChange = (next: boolean) => {
    if (isSaving) return;
    setSelected(saved);
    setError(undefined);
    setOpen(next);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setError(undefined);
    try {
      await setShareCover(props.shareId, current.filename);
      setSaved(current.filename);
      setOpen(false);
    } catch (err) {
      console.error("Failed to set cover:", err);
      setError(
        "Das Titelbild konnte nicht gespeichert werden. Bitte versuche es erneut.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <ImageIcon /> Titelbild
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_minmax(0,1fr)_auto]">
        <DialogHeader>
          <DialogTitle>Titelbild wählen</DialogTitle>
          <DialogDescription>
            Dieses Foto erscheint, wenn der Link geteilt wird, zum Beispiel in
            WhatsApp. Bereits geteilte Links zeigen weiter das alte Bild.
          </DialogDescription>
        </DialogHeader>

        {/* Same crop as in the link preview; the thumbnail fills in first. */}
        <div
          className="mx-auto aspect-[1.91] w-full max-w-sm bg-black/5 bg-cover bg-center"
          style={{
            backgroundImage: `url(${JSON.stringify(`${apiUrl}/${current.thumbUrl}`)})`,
          }}
        >
          <img
            key={current.filename}
            src={`${apiUrl}/${current.fullUrl}`}
            alt="Ausschnitt in der Vorschau"
            className="h-full w-full object-cover"
          />
        </div>

        <div
          role="radiogroup"
          aria-label="Titelbild"
          className="grid min-h-24 auto-rows-max grid-cols-4 gap-1 overflow-y-auto sm:grid-cols-5"
        >
          {props.files.map((file, index) => {
            const isSelected = file.filename === current.filename;
            return (
              <button
                key={file.filename}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={`Foto ${index + 1}`}
                disabled={isSaving}
                onClick={() => setSelected(file.filename)}
                className="relative aspect-square bg-black/5"
              >
                <img
                  src={`${apiUrl}/${file.thumbUrl}`}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                {isSelected && (
                  <span className="absolute inset-0 ring-4 ring-blue-500 ring-inset">
                    <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-blue-500 text-white">
                      <Check className="size-3" />
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <DialogFooter>
          {error && (
            <p role="alert" className="mr-auto text-sm text-red-600">
              {error}
            </p>
          )}
          <DialogClose asChild>
            <Button variant="outline" disabled={isSaving}>
              Abbrechen
            </Button>
          </DialogClose>
          <Button onClick={handleSave} loading={isSaving}>
            Speichern
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
