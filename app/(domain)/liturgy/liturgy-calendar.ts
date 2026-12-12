import { createHmac, timingSafeEqual } from "node:crypto";
import { Links } from "@/app/(shared)/Links";

// Calendar apps can't log in, so the feed URL itself carries a per-person signature.
function sign(personId: string) {
  return createHmac("sha256", process.env.EMMAUS_PRIVATE_KEY!)
    .update(`liturgy-calendar:${personId}`)
    .digest("base64url")
    .slice(0, 32);
}

export function verifyLiturgyCalendarToken(personId: string, token: string) {
  const expected = Buffer.from(sign(personId));
  const actual = Buffer.from(token);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function liturgyCalendarUrl(personId: string) {
  return `https://www.emmaus.wien${Links.DiensteKalender}?p=${encodeURIComponent(personId)}&t=${sign(personId)}`;
}

/** Signs off from one duty without logging in, authorised by the calendar signature. */
export function liturgySignOffUrl(personId: string, rosterId: string) {
  return `https://www.emmaus.wien${Links.DiensteAbmelden}?p=${encodeURIComponent(personId)}&t=${sign(personId)}&d=${encodeURIComponent(rosterId)}`;
}
