import { randomBytes } from "node:crypto";
import { pb } from "@/util/pocketbase";

/**
 * Pocketbase data access for Monatsmitteilungen (`monthlies`).
 * `data` is the persisted MonthlyEditorStore blob (see
 * app/monatsblatt/editor/store.ts); this layer treats it as opaque JSON.
 */

export interface MonthlyRecord {
  id: string;
  name: string;
  month: string; // "YYYY-MM"
  data: unknown;
  updated: string;
  draftVersion: string;
  publishedVersion: string;
  publicationJobs: string;
  approvedAt: string;
  requestedAt: string;
  reviewHash: string;
  /**
   * Publication result: the PDFs of the last completed approved render and when
   * they were generated. All three are empty until an issue is published, and
   * they are written together (never by the editor's save), so the links
   * always match `publishedAt`.
   */
  flyerPdfUrl: string;
  posterPdfUrl: string;
  /** Empty when the published issue has no Einlage. */
  insertPdfUrl: string;
  publishedAt: string;
  /**
   * When the issue was mailed to the newsletter recipients. Empty means "not
   * sent yet" — the send action refuses to run for a non-empty value.
   */
  newsletterSentAt: string;
}

export type MonthlyPublication = Pick<
  MonthlyRecord,
  "flyerPdfUrl" | "posterPdfUrl" | "insertPdfUrl" | "publishedAt"
>;

/** A published issue as the public page needs it (content included). */
export type PublishedMonthly = Pick<MonthlyRecord, "name" | "month" | "data"> &
  MonthlyPublication;

function isNotFound(err: unknown): boolean {
  return (
    !!err && typeof err === "object" && "status" in err && err.status === 404
  );
}

export async function fetchMonthlyByName(
  name: string,
): Promise<MonthlyRecord | undefined> {
  const client = await pb();
  try {
    const rec = await client
      .collection("monthlies")
      .getFirstListItem(client.filter("name = {:name}", { name }), {
        fields:
          "id,name,month,updated,data,draftVersion,publishedVersion,publicationJobs,approvedAt,requestedAt,reviewHash,flyerPdfUrl,posterPdfUrl,insertPdfUrl,publishedAt,newsletterSentAt",
      });
    return rec as unknown as MonthlyRecord;
  } catch (err) {
    if (isNotFound(err)) return undefined;
    throw err;
  }
}

/** All monthlies WITHOUT the heavy `data` blobs, newest month first. */
export async function fetchMonthlySpans(): Promise<
  Pick<
    MonthlyRecord,
    "id" | "name" | "month" | "updated" | "publishedAt" | "newsletterSentAt"
  >[]
> {
  const client = await pb();
  const rows = await client.collection("monthlies").getFullList({
    sort: "-month",
    fields: "id,name,month,updated,publishedAt,newsletterSentAt",
  });
  return rows as unknown as MonthlyRecord[];
}

/**
 * The issue the public page shows: published, its covered date range includes
 * today, and among those the highest issue month.
 *
 * Both conditions matter. Unpublished drafts have no PDFs to link to. And an
 * issue prepared (and published, to get its PDFs) weeks ahead must not replace
 * the one currently lying in the church — it appears the day its range starts,
 * which is also the day the previous one stops being current.
 *
 * Never throws: this drives a public page, which should fall back to "the next
 * issue is being prepared" rather than error out — including on installations
 * where the publication columns aren't migrated yet.
 */
export async function fetchCurrentPublishedMonthly(): Promise<
  PublishedMonthly | undefined
> {
  try {
    const client = await pb();
    // The date range lives inside the opaque published snapshot, so it can't be part
    // of the PB filter. Newest months first; the answer is the first match,
    // and looking three issues back is plenty for a monthly publication.
    const page = await client.collection("monthlies").getList(1, 3, {
      filter: "approvedAt != '' && publishedAt != ''",
      sort: "-month",
      fields:
        "name,month,publishedData,publishedAt,flyerPdfUrl,posterPdfUrl,insertPdfUrl",
    });
    const today = new Date().toISOString().slice(0, 10);
    return page.items
      .map(
        ({
          name,
          month,
          publishedData,
          publishedAt,
          flyerPdfUrl,
          posterPdfUrl,
          insertPdfUrl,
        }) => ({
          name,
          month,
          data: publishedData,
          publishedAt,
          flyerPdfUrl,
          posterPdfUrl,
          insertPdfUrl,
        }),
      )
      .find((issue) => {
        const range = (
          issue.data as { dateRange?: { start?: string; end?: string } } | null
        )?.dateRange;
        return (
          !!range?.start &&
          !!range.end &&
          range.start <= today &&
          today <= range.end
        );
      });
  } catch (error) {
    console.warn("Could not load the current monthly", { error });
    return undefined;
  }
}

/** Create or update (by unique name) a monthly. */
export async function upsertMonthlyRecord(monthly: {
  name: string;
  month: string;
  data: unknown;
}): Promise<MonthlyRecord> {
  const client = await pb();
  const existing = await fetchMonthlyByName(monthly.name);
  if (existing && existing.month !== monthly.month)
    throw Error("Ausgabe und Monat stimmen nicht überein.");
  const values = {
    ...monthly,
    draftVersion: randomBytes(24).toString("hex"),
    publicationJobs: "",
  };
  const collection = client.collection("monthlies");
  const saved = (await (existing
    ? collection.update(existing.id, values)
    : collection.create(values))) as unknown as MonthlyRecord;
  if (saved.draftVersion !== values.draftVersion)
    throw Error("Freigabe-Migration fehlt.");
  return saved;
}
