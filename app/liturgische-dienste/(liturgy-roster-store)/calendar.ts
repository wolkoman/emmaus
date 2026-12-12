"use server";

import { resolveUserFromServer } from "@/app/(shared)/UserHandler";
import { isLiturgyUser } from "@/app/liturgische-dienste/(liturgy-roster-store)/permission-util";
import { liturgyCalendarUrl } from "@/domain/liturgy/liturgy-calendar";

export async function getLiturgyCalendarUrl(): Promise<string> {
  const user = await resolveUserFromServer();
  if (!user || !isLiturgyUser(user)) throw Error("Unauthenticated");
  return liturgyCalendarUrl(user._id);
}
