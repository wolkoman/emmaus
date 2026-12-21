import { createHash, randomBytes } from "node:crypto";
import { render, toPlainText } from "@react-email/components";
import { pb } from "@/util/pocketbase";
import { transporter, mailOptions } from "@/app/(shared)/mail/sendMail";
import MonthlyApproval from "@/emails/monthly-approval";
import type { MonthlyRecord } from "./monthly-repo";
import { requestPdfRender } from "@/domain/render/render-job";
import { publicOrigin } from "@/domain/render/origin";
import { layoutPrintJob, type MonthlyLayout } from "@/app/monatsblatt/poster";

// Zvonko Brezovski's immutable PocketBase ID. Never take a recipient from the editor.
const priestId = "tcphoen5rw34lgz";
const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export const hasInsert = (r: MonthlyRecord) =>
  !!(r.data as { hasInsert?: boolean } | null)?.hasInsert;
export function pending(r: MonthlyRecord) {
  return (
    !!r.reviewHash && Date.parse(r.requestedAt) + 7 * 86400000 > Date.now()
  );
}
export function status(r: MonthlyRecord) {
  return {
    name: r.name,
    approvedAt: r.approvedAt,
    requestedAt: r.requestedAt,
    pending: pending(r),
    publishedAt: r.publishedAt,
    current: !!r.publishedAt && r.publishedVersion === r.draftVersion,
    rendering:
      !!r.publicationJobs && Date.parse(r.updated) + 5 * 60_000 > Date.now(),
    flyer: r.flyerPdfUrl,
    poster: r.posterPdfUrl,
    insert: r.insertPdfUrl,
    withInsert: hasInsert(r),
  };
}
async function transition(
  op: "request" | "cancel" | "approve" | "register",
  r: MonthlyRecord,
  fields: object,
) {
  const client = await pb();
  await client.send("/api/emmaus-monthly/" + op, {
    method: "POST",
    body: { id: r.id, version: r.draftVersion, ...fields },
    requestKey: null,
  });
}

export async function requestReview(r: MonthlyRecord) {
  if (r.approvedAt || pending(r))
    throw Error("Bereits angefragt oder freigegeben");
  const client = await pb();
  const priest = await client
    .collection("persons")
    .getOne(priestId, { fields: "active,email" });
  if (
    !priest.active ||
    !priest.email ||
    !/^[^\s,;<>@]+@[^\s,;<>@]+$/.test(priest.email)
  )
    throw Error("Keine aktive Mailadresse");
  const token = randomBytes(32).toString("hex");
  const hash = digest(token);
  const link = publicOrigin() + "/monatsblatt/freigabe#" + r.id + "." + token;
  const html = await render(
    MonthlyApproval({ name: r.name, link, insert: hasInsert(r) }),
  );
  await transition("request", r, { hash });
  try {
    const info = await transporter.sendMail({
      ...mailOptions,
      to: priest.email,
      subject: "Bitte um Freigabe des Monatsblatts für " + r.name,
      html,
      text: toPlainText(html),
    });
    if (!info.accepted.length) throw Error("Mail abgelehnt");
  } catch (error) {
    await transition("cancel", r, { hash });
    throw error;
  }
}

export async function reviewRecord(key: string) {
  if (typeof key !== "string" || !/^\w{15}\.[a-f0-9]{64}$/.test(key)) return;
  const [id, token] = key.split(".");
  const client = await pb();
  const r = (await client
    .collection("monthlies")
    .getOne(id)) as unknown as MonthlyRecord;
  if (r.approvedAt || !pending(r) || r.reviewHash !== digest(token)) return;
  return r;
}

export async function approve(r: MonthlyRecord) {
  await transition("approve", r, { hash: r.reviewHash });
}

export function printJob(r: MonthlyRecord, layout: MonthlyLayout) {
  const { path, widthMm, heightMm } = layoutPrintJob(layout, r.name);
  return { path: path + "?v=" + r.draftVersion, widthMm, heightMm };
}

export async function publish(r: MonthlyRecord) {
  if (!r.approvedAt || !r.draftVersion) throw Error("Keine Freigabe");
  const base = (
    process.env.PB_PUBLIC_URL ||
    process.env.POCKETBASE_URL ||
    ""
  ).replace(/\/$/, "");
  if (!base) throw Error("PocketBase-URL fehlt");
  const layouts: MonthlyLayout[] = ["flyer", "poster"];
  if (hasInsert(r)) layouts.push("insert");
  const ids = await Promise.all(
    layouts.map(async (layout) => {
      const { path, widthMm, heightMm } = printJob(r, layout);
      return (
        await requestPdfRender(publicOrigin() + path, { widthMm, heightMm })
      ).id;
    }),
  );
  await transition("register", r, { base, ids });
}
