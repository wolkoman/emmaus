import { FileInfo } from "@/app/(shared)/ResourceAPI";

/** The photo in link previews: the chosen one, else the first suitable. */
export function previewCover(
  files: FileInfo[],
  chosen?: string,
): FileInfo | undefined {
  return (
    files.find((f) => f.filename === chosen) ??
    // Previews are cropped to landscape, which cuts heads off portrait photos.
    files.find((f) => f.width && f.height && f.width / f.height >= 1.2) ??
    files[0]
  );
}
