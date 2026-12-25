"use server";

import { resolveUserFromServer } from "@/app/(shared)/UserHandler";
import { setSharedLinkCover } from "@/domain/forms/forms-repo";
import { revalidatePath } from "next/cache";

/** Any logged-in member may change it, as with creating share links. */
export async function setShareCover(
  shareId: string,
  filename: string,
): Promise<void> {
  const person = await resolveUserFromServer();
  if (!person) {
    throw new Error("No authorization");
  }

  await setSharedLinkCover(shareId, filename);
  revalidatePath(`/resourcen/shared/${shareId}`);
}
