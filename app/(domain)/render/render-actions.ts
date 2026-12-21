"use server";

import { getRender, requestPdfRender } from "@/app/(domain)/render/render-job";
import type {
  PaperOptions,
  RenderRecord,
} from "@/app/(domain)/render/render-repo";
import { resolveUserFromServer } from "@/app/(shared)/UserHandler";
import { CpPersonCompetences } from "@/util/cockpit.generated";

/**
 * Server actions for requesting PDF renders from the editor UI
 * (see docs/pdf-render-jobs.md).
 *
 * Usage pattern in an editor component:
 *
 *   const { id } = await startPdfRender("/monatsblatt/print/xyz", {
 *     widthMm: 297, heightMm: 210,
 *   });
 *   // then poll pollPdfRender(id) every ~2s until status is "done"/"error"
 *   // and offer record.pdfUrl as the download link.
 */

import { publicOrigin } from "./origin";
async function assertEditor(): Promise<void> {
  const person = await resolveUserFromServer();
  if (!person?.competences.includes(CpPersonCompetences.WeeklyEditor)) {
    throw new Error("No authorization");
  }
}

/**
 * Kick off a PDF render of a print route (e.g. "/monatsblatt/print/xyz").
 * Returns the pending render record; poll with `pollPdfRender`.
 */
export async function startPdfRender(
  printPath: string,
  paper: PaperOptions,
): Promise<RenderRecord> {
  await assertEditor();
  if (!printPath.startsWith("/")) {
    throw new Error("printPath must be a relative path starting with /");
  }
  return requestPdfRender(`${publicOrigin()}${printPath}`, paper);
}

export async function pollPdfRender(id: string): Promise<RenderRecord> {
  await assertEditor();
  return getRender(id);
}
