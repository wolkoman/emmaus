import { notifyAdmin } from "@/app/(shared)/Telegram";
import { liturgyRepo } from "@/domain/liturgy/liturgy-repo";
import {
  CpLiturgyEvent,
  CpLiturgyRoster,
  CpLiturgyRosterStatus,
} from "@/util/cockpit.generated";

/** Signs a person off from one duty; callers check that it is theirs. */
export async function cancelDuty(
  roster: CpLiturgyRoster,
  liturgyEvent: CpLiturgyEvent,
  personName: string,
) {
  const repo = liturgyRepo();
  await notifyAdmin(
    `${personName} has cancelled ${roster.position} (${liturgyEvent._id})`,
  );
  const [updatedRoster, updatedLiturgyEvent] = await Promise.all([
    repo.saveLiturgyRoster({
      ...roster,
      status: CpLiturgyRosterStatus.Cancelled,
    }),
    repo.saveLiturgyEvent({
      ...liturgyEvent,
      cancellations: [
        ...(liturgyEvent.cancellations ?? []),
        { value: roster.userId },
      ],
    }),
  ]);
  return { updatedRoster, updatedLiturgyEvent };
}
