"use server";

import { resolveUserFromServer } from "@/app/(shared)/UserHandler";
import { isLiturgyUser } from "@/app/liturgische-dienste/(liturgy-roster-store)/permission-util";
import {
  CpLiturgyEvent,
  CpLiturgyRoster,
  CpLiturgyRosterPosition,
} from "@/util/cockpit.generated";
import { liturgyRepo } from "@/domain/liturgy/liturgy-repo";
import { cancelDuty } from "@/domain/liturgy/liturgy-cancel";

export async function cancelLiturgicalService(
  liturgyEventId: string,
  position: CpLiturgyRosterPosition,
): Promise<{
  updatedLiturgyEvent: CpLiturgyEvent;
  updatedRoster: CpLiturgyRoster;
}> {
  const repo = liturgyRepo();
  const [user, roster, liturgyEvent] = await Promise.all([
    resolveUserFromServer(),
    repo.fetchOneLiturgyRoster({ position, liturgyEventId }),
    repo.fetchOneLiturgyEvent({ _id: liturgyEventId }),
  ]);

  if (!user || !roster || !liturgyEvent || !isLiturgyUser(user)) {
    throw Error("Unauthenticated");
  }
  if (roster.userId !== user._id) throw Error("Unauthorized");

  const { updatedRoster, updatedLiturgyEvent } = await cancelDuty(
    roster,
    liturgyEvent,
    user.name,
  );
  return {
    updatedRoster: updatedRoster!,
    updatedLiturgyEvent: updatedLiturgyEvent!,
  };
}
