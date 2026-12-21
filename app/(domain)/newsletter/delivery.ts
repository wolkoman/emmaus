import { toPlainText } from "@react-email/components";
import type { Job, Result } from "./queue";

const base = "https://www.emmaus.wien/newsletter";
const optOut = base + "/abmelden";
export const validAddress = (value: string) =>
  value.length <= 254 &&
  /^[^\s@,;<>:"()\\]+@[^\s@,;<>:"()\\]+\.[^\s@,;<>:"()\\]+$/.test(value);

// Only fixed editorial destinations. No subscriber data, dynamic query strings,
// confirmation links, image sources or arbitrary redirect targets.
export function allowedDestination(url: string) {
  return (
    /^https:\/\/(?:www\.)?emmaus\.wien(?:\/(?:kontakt|termine|artikel\/[a-z0-9]{15}\/[a-z0-9-]+)?)?$/.test(
      url,
    ) || url === "https://instagram.com/pfarreemmaus"
  );
}
export function freeze(html: string, id: string) {
  const urls: string[] = [];
  if (!html.includes('href="' + optOut + '"')) throw Error("Abmeldelink fehlt");
  const linked = html.replace(
    /(<a\s[^>]*?\bhref=")([^"]+)"/gi,
    (all, prefix, url) => {
      if (!allowedDestination(url)) return all;
      if (!urls.includes(url)) urls.push(url);
      return prefix + base + "/klick/" + id + "/" + urls.indexOf(url) + '"';
    },
  );
  return { html: linked, plain: toPlainText(linked), urls };
}

export type Message = {
  to: string;
  subject: string;
  html: string;
  text: string;
};
export type Send = (message: Message) => Promise<{ accepted: unknown[] }>;
export async function deliver(
  job: Job,
  send: Send,
): Promise<{ state: Result; code: number }> {
  const to = job.to.trim();
  if (!validAddress(to)) return { state: "failed", code: 0 };
  // Fragment remains in the browser until the person confirms via POST.
  const link = optOut + "#" + job.campaign + "." + job.token;
  try {
    const info = await send({
      to,
      subject: job.subject,
      html: job.html.replaceAll('href="' + optOut + '"', 'href="' + link + '"'),
      text: job.plain.replaceAll(optOut, link),
    });
    return { state: info.accepted.length ? "accepted" : "failed", code: 0 };
  } catch (error) {
    const code = Number((error as { responseCode?: number })?.responseCode);
    // An explicit SMTP rejection is a failure. A timeout after DATA is ambiguous.
    return code >= 400 && code < 600
      ? { state: "failed", code }
      : { state: "unknown", code: 0 };
  }
}
