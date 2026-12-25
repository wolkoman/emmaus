import { Folder } from "@/app/(shared)/ResourceAPI";

interface GalleryInfoProps {
  folder: Folder;
  expiration?: string;
}

/** One quiet line about the folder; the photos should get the attention. */
export function GalleryInfo({ folder, expiration }: GalleryInfoProps) {
  const uploaded = new Date(folder.createdAt).toLocaleString("de-AT", {
    dateStyle: "medium",
    timeZone: "Europe/Vienna",
  });
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-black/60">
      {folder.credit && <span>Fotos: {folder.credit}</span>}
      <span>Hochgeladen: {uploaded}</span>
      {expiration && (
        <span>
          Geteilt bis:{" "}
          {new Date(expiration).toLocaleString("de-AT", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Europe/Vienna",
          })}
        </span>
      )}
    </p>
  );
}
