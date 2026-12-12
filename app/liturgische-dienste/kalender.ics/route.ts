import ical, { ICalEventStatus } from "ical-generator";
import { CalendarTag } from "@/domain/events/EventMapper";
import { loadEvents } from "@/domain/events/EventsLoader";
import { EventLoadAccess } from "@/domain/events/EventLoadOptions";
import {
  liturgySignOffUrl,
  verifyLiturgyCalendarToken,
} from "@/domain/liturgy/liturgy-calendar";
import { liturgyRepo } from "@/domain/liturgy/liturgy-repo";
import { roleToString } from "@/domain/service/Service";
import { readingToBibleServerUrl } from "@/util/bibleServer";
import {
  CpLiturgyRosterPosition,
  CpLiturgyRosterStatus,
} from "@/util/cockpit.generated";

const PAST_DAYS = 60;

/** Personal feed of one person's duties, for subscribing in a calendar app. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const personId = params.get("p") ?? "";
  const token = params.get("t") ?? "";
  if (!personId || !verifyLiturgyCalendarToken(personId, token)) {
    return new Response("Not found", { status: 404 });
  }

  const repo = liturgyRepo();
  const since = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Vienna",
  }).format(Date.now() - PAST_DAYS * 24 * 3600 * 1000);
  const [person, rosters, liturgyEvents, liturgies] = await Promise.all([
    repo.fetchOnePerson({ _id: personId }),
    repo.fetchLiturgyRosters(),
    repo.fetchLiturgyEvents(),
    repo.fetchLiturgy(),
  ]);
  if (!person) return new Response("Not found", { status: 404 });

  // Only informed duties: assigned ones are still drafts the person hasn't been told about.
  const duties = rosters
    .filter(
      (r) =>
        r.userId === personId && r.status === CpLiturgyRosterStatus.Informed,
    )
    .map((roster) => ({
      roster,
      liturgyEvent: liturgyEvents.find((e) => e._id === roster.liturgyEventId),
    }))
    .filter(({ liturgyEvent }) => liturgyEvent && liturgyEvent.date >= since);

  const events = await loadEvents({
    access: EventLoadAccess.READER,
    ids: duties.map(({ liturgyEvent }) => liturgyEvent!.eventId),
  }).then((x) => x.events);

  const calendar = ical({
    name: "Meine liturgischen Dienste",
    description: `Liturgische Dienste von ${person.name}, Pfarre Emmaus am Wienerberg`,
    ttl: 3600,
  });

  for (const { roster, liturgyEvent } of duties) {
    const event = events.find((e) => e.id === liturgyEvent!.eventId);
    if (!event) continue;
    const liturgy = liturgies[event.date]?.find(
      (l) => l.name === liturgyEvent!.liturgyName,
    );
    const reading =
      roster.position === CpLiturgyRosterPosition.READER1
        ? liturgy?.reading1
        : roster.position === CpLiturgyRosterPosition.READER2
          ? liturgy?.reading2
          : undefined;
    const role = roleToString(roster.position);
    const signOffLink = liturgySignOffUrl(personId, roster._id);

    calendar.createEvent({
      id: `liturgy-${roster._id}@emmaus.wien`,
      summary: `${event.summary} (${role})`,
      start: new Date(event.start.dateTime),
      end: new Date(event.end.dateTime),
      description: [
        reading &&
          `Lesung: ${reading}\n${readingToBibleServerUrl(reading)}`.trim(),
        `Verhindert? Hier abmelden:\n${signOffLink}`,
      ]
        .filter(Boolean)
        .join("\n\n"),
      url: signOffLink,
      status: event.tags.includes(CalendarTag.cancelled)
        ? ICalEventStatus.CANCELLED
        : ICalEventStatus.CONFIRMED,
    });
  }

  return new Response(calendar.toString(), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="liturgische-dienste.ics"',
      "Cache-Control": "private, max-age=900",
    },
  });
}
