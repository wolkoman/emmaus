"use server";

import { createHash, randomBytes } from "node:crypto";
import { toPlainText } from "@react-email/components";
import { resolveUserFromServer } from "@/app/(shared)/UserHandler";
import { mailOptions, transporter } from "@/app/(shared)/mail/sendMail";
import {
  canEditNewsletter,
  canSendNewsletter,
} from "@/domain/newsletter/permissions";
import {
  archivedContent,
  starter,
  ContentError,
  renderContent,
} from "@/domain/newsletter/content";
import { build, catalog, draftSource } from "@/domain/newsletter/catalog";
import { freeze, deliver, validAddress } from "@/domain/newsletter/delivery";
import { enabled, queue, type Fields } from "@/domain/newsletter/queue";

import { pb } from "@/util/pocketbase";
import { CpPersonCompetences, type CpPerson } from "@/util/cockpit.generated";

// A signed session can outlive a permission revocation.
async function requireSender(person: CpPerson) {
  if (!canSendNewsletter(person) || !person._id)
    throw Error("Kein Versandrecht");
  const client = await pb();
  const current = await client
    .collection("persons")
    .getFirstListItem(
      client.filter('cockpit_id = {:id} || (cockpit_id = "" && id = {:id})', {
        id: person._id,
      }),
      { fields: "active,competences" },
    );
  if (
    !current.active ||
    !current.competences?.includes(CpPersonCompetences.NewsletterSend)
  )
    throw Error("Kein Versandrecht");
}

async function editor() {
  const person = await resolveUserFromServer();
  if (!person || !canEditNewsletter(person)) throw Error("Kein Zugriff");
  return person;
}
export async function overview() {
  const person = await editor();
  return {
    ...(await catalog()),
    canSend: canSendNewsletter(person),
    email: person.email || "",
  };
}
export async function lastExample() {
  await editor();
  const { issues, totals } = await catalog();
  const accepted = new Set(
    totals
      .filter((t) => t.state === "accepted" && t.total > 0)
      .map((t) => t.campaign),
  );
  const last = issues
    .filter(
      (i) =>
        i.state === "done" && i.finished && (i.legacy || accepted.has(i.id)),
    )
    .sort((a, b) => Date.parse(b.finished) - Date.parse(a.finished))[0];
  if (!last) return null;
  // Legacy deliveries only recorded a timestamp. Never substitute a later saved draft.
  const content = last.legacy
    ? await draftSource({ ...last, id: "" })
    : archivedContent(last.id, await queue("details", { id: last.id }));
  return {
    subject: last.subject,
    preview: last.preview,
    legacy: last.legacy,
    content,
  };
}

async function find(source: string) {
  const { issues } = await catalog();
  const issue = issues.find((x) => x.source === source);
  if (!issue) throw Error("Ausgabe fehlt");
  return issue;
}
function fingerprint(html: string) {
  return createHash("sha256").update(html).digest("hex");
}
function validTitle(title: string) {
  return (
    typeof title === "string" &&
    !!title.trim() &&
    title.length <= 120 &&
    !/[\r\n\0]/.test(title)
  );
}
export async function createDraft(name: string) {
  await editor();
  if (!validTitle(name)) throw Error("Ungültiger Titel");
  const title = name.trim();
  const id = randomBytes(16).toString("hex");
  const source = "custom-" + id;
  await queue("save", {
    id,
    source,
    revision: 0,
    title,
    subject: title,
    preview: "Neues aus der Pfarre Emmaus am Wienerberg",
    content: starter(title),
  });
  return source;
}
export async function inspect(source: string, preview: string, input?: string) {
  await editor();
  let content = input;
  if (content === undefined) {
    const issue = await find(source);
    if (issue.state !== "draft")
      return {
        ...(await queue("details", { id: issue.id })),
        fingerprint: "",
        content: "",
        error: "",
      };
    content = await draftSource(issue);
  }
  const base = { content, links: [], html: "", fingerprint: "", error: "" };
  if (typeof preview !== "string" || preview.length > 250)
    return { ...base, error: "Vorschautext zu lang" };
  try {
    const html = await renderContent(content, preview.trim());
    return { ...base, html, fingerprint: fingerprint(html) };
  } catch (e) {
    if (e instanceof ContentError) return { ...base, error: e.message };
    throw e;
  }
}
type Operation =
  | { op: "save" }
  | { op: "test"; to: string }
  | { op: "send"; count: number; fingerprint: string };
export async function change(
  source: string,
  revision: number,
  fields: Fields,
  action: Operation,
) {
  const person = await editor();
  const issue = await find(source);
  if (issue.revision !== revision)
    return "Die Ausgabe wurde geändert. Bitte aktualisieren.";
  try {
    if (issue.state !== "draft")
      return "Diese Ausgabe kann nicht mehr bearbeitet werden.";
    const subject = fields.subject.trim(),
      preview = fields.preview.trim();
    if (
      !subject ||
      !preview ||
      subject.length > 160 ||
      preview.length > 250 ||
      /[\r\n\0]/.test(subject + preview)
    )
      return "Bitte Betreff und Vorschautext prüfen.";
    const id = issue.id || randomBytes(16).toString("hex");
    const title = issue.monthly ? issue.title : fields.title?.trim();
    if (!title || !validTitle(title)) return "Bitte den internen Titel prüfen.";
    const content = fields.content;
    if (!content) return "Bitte den HTML-Inhalt ergänzen.";
    const data = { id, source, revision, subject, preview, title };
    if (action.op === "save") {
      await renderContent(content, preview);
      await queue("save", { ...data, content });
      return null;
    }
    if (!enabled()) return "Der Versand ist gesperrt.";
    await requireSender(person);
    if (
      content.includes("[Einstieg zum Anlass]") ||
      content.includes("[Überschrift]") ||
      content.includes("[Beitrag]")
    )
      return "Bitte zuerst die Platzhalter ersetzen.";
    const { html, monthlyId, updated } = await build(issue, preview, content);
    if (action.op === "test") {
      const to = action.to.trim();
      if (!validAddress(to))
        return "Bitte eine einzelne gültige Adresse angeben.";
      const info = await transporter.sendMail({
        ...mailOptions,
        to,
        subject: "[Test] " + subject,
        html,
        text: toPlainText(html),
      });
      return info.accepted.length ? null : "Testmail wurde abgelehnt.";
    }
    if (
      action.op !== "send" ||
      !issue.published ||
      !issue.count ||
      action.count !== issue.count ||
      fingerprint(html) !== action.fingerprint
    )
      return "Ausgabe oder Empfängerzahl hat sich geändert. Bitte erneut prüfen.";
    await queue("start", {
      ...data,
      monthlyId,
      updated,
      count: issue.count,
      ...freeze(html, id),
    });
    return { id };
  } catch (error) {
    if (error instanceof ContentError) return error.message;
    return "Vorgang nicht bestätigt. Bitte den aktuellen Stand neu laden und prüfen.";
  }
}

// Keep each server action short. Only a confirmed send or explicit resume
// starts this loop in the editor. Each claim belongs to that issue alone.
export async function sendBatch(id: string) {
  const person = await editor();
  if (!enabled() || !/^[a-f0-9]{32}$/.test(id)) throw Error("Versand gesperrt");
  await requireSender(person);
  const started = Date.now();
  let processed = 0;
  while (processed < 5 && Date.now() - started < 15000) {
    const job = await queue("claim", { id });
    if ("empty" in job) return { processed, more: false };
    processed++;
    if ("skipped" in job) continue;
    const result = await deliver(job, (message) =>
      transporter.sendMail({ ...mailOptions, ...message }),
    );
    await queue("finish", { id: job.id, ...result });
  }
  return { processed, more: true };
}
