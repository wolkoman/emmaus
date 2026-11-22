// YouTube links (watch, youtu.be, /live/) are embedded; other links only get the button.
const STREAM_URL = "https://www.youtube.com/watch?v=CoK1opEfoUc";

/** The Carlo Acutis event on /carlo: the Mass livestream; texts are in i18n.ts. */
export const LIVESTREAM = {
  // UTC, so the countdown doesn't depend on the viewer's time zone (16:00 in Vienna).
  start: "2026-11-21T15:00:00Z",
  streamUrl: STREAM_URL,
  // A YouTube live video stays at its address as the recording afterwards.
  recordingUrl: STREAM_URL,
};

/** After this, /carlo thanks viewers and the language banner disappears. */
export const LIVESTREAM_ENDS_AFTER = 3 * 60 * 60 * 1000;

/** UTC times of the programme after the Mass (17:00, and the film at 19:00 and 19:20 in Vienna). */
export const MEETING_START = "2026-11-21T16:00:00Z";
// The cinema added the 19:20 screening in a second room after 19:00 sold out.
export const FILM_STARTS = ["2026-11-21T18:00:00Z", "2026-11-21T18:20:00Z"];

/** Until then (6 December, Vienna) the homepage and /heilige-messe still point to the recording. */
export const RECORDING_LINKED_UNTIL = "2026-12-05T23:00:00Z";
