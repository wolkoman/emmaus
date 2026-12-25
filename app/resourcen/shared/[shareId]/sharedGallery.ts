import {
  apiUrl,
  FileInfo,
  Folder,
  getFiles,
  getFolders,
} from "@/app/(shared)/ResourceAPI";
import { fetchOneSharedLink } from "@/domain/forms/forms-repo";
import React from "react";

export type SharedGallery = {
  folder: Folder;
  files: FileInfo[];
  expiration: string;
};

/** The photos behind a share link; undefined if it is unknown or expired. */
export const getSharedGallery = React.cache(async function getSharedGallery(
  shareId: string,
): Promise<SharedGallery | undefined> {
  const sharedLink = await fetchOneSharedLink(shareId);
  if (!sharedLink || new Date() > new Date(sharedLink.expiration)) {
    return undefined;
  }

  const folders = await getFolders();
  const folder = folders.find((folder) => folder.id === sharedLink.folder);
  if (!folder) return undefined;

  const sharedPhotoIds = new Set(
    sharedLink.ids.map((idObj) => idObj.value as string),
  );
  const files = (await getFiles(folder.id)).filter((file) =>
    sharedPhotoIds.has(file.filename),
  );

  return { folder, files, expiration: sharedLink.expiration };
});

const PREVIEW_WIDTH = 1200;

/** Title, text and image for link previews (WhatsApp etc.). */
export function sharePreview({ folder, files }: SharedGallery) {
  // Previews are cropped to landscape, which cuts heads off portrait photos.
  const cover =
    files.find((f) => f.width && f.height && f.width / f.height >= 1.2) ??
    files[0];
  const count = files.length === 1 ? "1 Foto" : `${files.length} Fotos`;

  return {
    title: folder.name,
    description: `${count} aus der Pfarre Emmaus am Wienerberg`,
    // Resized by Next: WhatsApp ignores images of several MB, as the originals are.
    image: cover && {
      url: `/_next/image?${new URLSearchParams({
        url: `${apiUrl}/${cover.fullUrl}`,
        w: String(PREVIEW_WIDTH),
        q: "75",
      })}`,
      ...(cover.width &&
        cover.height && {
          width: Math.min(PREVIEW_WIDTH, cover.width),
          height: Math.round(
            Math.min(PREVIEW_WIDTH, cover.width) * (cover.height / cover.width),
          ),
        }),
    },
  };
}
