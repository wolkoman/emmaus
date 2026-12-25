"use client";

import { apiUrl, FileInfo, Folder } from "@/app/(shared)/ResourceAPI";
import { AppSegmented } from "@/components/intern/AppUI";
import { Check } from "lucide-react";
import { useCallback, useState } from "react";
import { GalleryInfo } from "./GalleryInfo";
import { Lightbox } from "./Lightbox";
import { useJustifiedLayout } from "./useJustifiedLayout";

export interface GallerySelection {
  enabled: boolean;
  selected: Set<string>;
  onToggle: (filename: string) => void;
}

type PhotoSize = "overview" | "large";

const PHOTO_SIZES = [
  { value: "overview", label: "Übersicht" },
  { value: "large", label: "Groß" },
] as const;

// Large: one photo per row on phones, two or three on wide screens.
const ROW_HEIGHT: Record<PhotoSize, (width: number) => number> = {
  overview: () => 220,
  large: (width) => (width < 640 ? Infinity : Math.min(560, width * 0.8)),
};

export function BaseGallery(props: {
  folder: Folder;
  files: FileInfo[];
  showInfo?: boolean;
  expiration?: string;
  selection?: GallerySelection;
}) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [photoSize, setPhotoSize] = useState<PhotoSize>("overview");
  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  const items = props.files.map((file) => ({
    ...file,
    aspectRatio:
      file.width && file.height && file.height > 0
        ? file.width / file.height
        : 1,
  }));

  const { containerRef, rows, gap } = useJustifiedLayout(items, {
    gap: 4,
    targetRowHeight: ROW_HEIGHT[photoSize],
  });

  const selectionEnabled = props.selection?.enabled ?? false;

  return (
    <>
      <div className="mb-2 flex items-baseline justify-between gap-4 max-sm:px-2">
        {props.showInfo && (
          <GalleryInfo folder={props.folder} expiration={props.expiration} />
        )}
        <div className="ml-auto shrink-0">
          <AppSegmented
            label="Größe der Fotos"
            options={PHOTO_SIZES}
            value={photoSize}
            onChange={setPhotoSize}
            quiet
          />
        </div>
      </div>

      <div
        ref={containerRef}
        className="flex flex-col"
        style={{ gap, minHeight: 220 }}
      >
        {rows.map((row, rowIndex) => (
          <div key={rowIndex} className="flex" style={{ gap }}>
            {row.map(({ item: file, index, width, height }) => {
              const isSelected = props.selection?.selected.has(file.filename);

              return (
                <div
                  key={file.filename}
                  className="relative shrink-0"
                  style={{ width, height }}
                >
                  <button
                    onClick={() =>
                      selectionEnabled
                        ? props.selection?.onToggle(file.filename)
                        : setLightboxIndex(index)
                    }
                    className="group relative block h-full w-full overflow-hidden bg-black/5"
                    aria-label={
                      selectionEnabled
                        ? `Foto ${index + 1} auswählen`
                        : `Foto ${index + 1} öffnen`
                    }
                    aria-pressed={selectionEnabled ? isSelected : undefined}
                  >
                    <GalleryPhoto file={file} sharp={photoSize === "large"} />
                  </button>

                  {selectionEnabled && isSelected && (
                    <div className="pointer-events-none absolute inset-0 ring-4 ring-blue-500 ring-inset">
                      <div className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-blue-500 text-white shadow-lg">
                        <Check className="h-4 w-4" />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {lightboxIndex !== null && (
        <Lightbox
          files={props.files}
          initialIndex={lightboxIndex}
          onClose={closeLightbox}
        />
      )}
    </>
  );
}

/** Thumbnail; `sharp` lays the full resolution over it once it is loaded. */
function GalleryPhoto(props: { file: FileInfo; sharp: boolean }) {
  const [fullLoaded, setFullLoaded] = useState(false);
  return (
    <>
      <img
        src={`${apiUrl}/${props.file.thumbUrl}`}
        alt={props.file.filename}
        loading="lazy"
        className="h-full w-full object-cover"
      />
      {props.sharp && (
        <img
          src={`${apiUrl}/${props.file.fullUrl}`}
          alt=""
          loading="lazy"
          onLoad={() => setFullLoaded(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
            fullLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </>
  );
}
