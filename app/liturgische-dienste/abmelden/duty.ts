import { loadEvents } from "@/domain/events/EventsLoader";
import { EventLoadAccess } from "@/domain/events/EventLoadOptions";
import { verifyLiturgyCalendarToken } from "@/domain/liturgy/liturgy-calendar";
import { liturgyRepo } from "@/domain/liturgy/liturgy-repo";
import { CpLiturgyRosterStatus } from "@/util/cockpit.generated";

export type SignOffParams = { p?: string; t?: string; d?: string };

/** The duty a calendar sign-off link points to, and whether it can still be cancelled. */
export async function findSignOffDuty({
  p = "",
  t = "",
  d = "",
}: SignOffParams) {
  if (!p || !d || !verifyLiturgyCalendarToken(p, t)) {
    return { state: "invalid" as const };
  }
  const repo = liturgyRepo();
  const [person, rosters] = await Promise.all([
    repo.fetchOnePerson({ _id: p }),
    repo.fetchLiturgyRosters(),
  ]);
  const roster = rosters.find((r) => r._id === d && r.userId === p);
  if (!person || !roster) return { state: "invalid" as const };
  if (roster.status === CpLiturgyRosterStatus.Cancelled) {
    return { state: "cancelled" as const };
  }

  const liturgyEvent = await repo.fetchOneLiturgyEvent({
    _id: roster.liturgyEventId,
  });
  if (!liturgyEvent) return { state: "invalid" as const };
  const event = await loadEvents({
    access: EventLoadAccess.READER,
    ids: [liturgyEvent.eventId],
  }).then((x) => x.events[0]);
  if (!event || new Date(event.start.dateTime).getTime() < Date.now()) {
    return { state: "past" as const };
  }
  return { state: "open" as const, person, roster, liturgyEvent, event };
}
