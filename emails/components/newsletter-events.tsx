import * as React from "react";
import * as styles from "../styles";
export interface CalendarEvent {
  date: string;
  time: string | null;
  summary: string;
  description?: string;
}

export function NewsletterEvents({ events }: { events: CalendarEvent[] }) {
  const groupedEvents = events.reduce(
    (acc, event) => {
      if (!acc[event.date]) acc[event.date] = [];
      acc[event.date].push(event);
      return acc;
    },
    {} as Record<string, CalendarEvent[]>,
  );
  const eventDates = Object.keys(groupedEvents);

  return (
    <table className="events" style={styles.eventsTable}>
      <tbody>
        {eventDates.map((date) => (
          <React.Fragment key={date}>
            {groupedEvents[date].map((event, eventIndex) => (
              <tr key={`${date}-${eventIndex}`}>
                <td
                  className={eventIndex === 0 ? "event-day" : "event-repeat"}
                  style={styles.eventDateCell}
                >
                  {eventIndex === 0 ? date : ""}
                </td>
                <td className="event-time" style={styles.eventTimeCell}>
                  {event.time || ""}
                </td>
                <td className="event-info" style={styles.eventInfoCell}>
                  <div style={styles.eventSummary}>{event.summary}</div>
                  {event.description && (
                    <div
                      className="event-note"
                      style={styles.eventDescriptionCell}
                    >
                      {event.description}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </React.Fragment>
        ))}
      </tbody>
    </table>
  );
}
