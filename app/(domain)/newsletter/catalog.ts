import { render } from "@react-email/components";
import Christmas, {
  defaultPreview as christmasPreview,
} from "@/emails/one-time/christmas-newsletter";
import NewYear, {
  defaultPreview as newYearPreview,
} from "@/emails/one-time/new-year-newsletter";
import {
  fetchMonthlyByName,
  fetchMonthlySpans,
} from "@/domain/monthly/monthly-repo";
import { monthlyMail } from "@/app/monatsblatt/editor/mail/monatsmitteilungen";
import { renderContent, extractContent } from "./content";
import { queue, enabled, type Campaign } from "./queue";

const editions = [
  {
    source: "christmas-2026",
    title: "Weihnachten 2026",
    subject: "Gesegnete Weihnachten aus Emmaus!",
    preview: christmasPreview,
    template: Christmas,
  },
  {
    source: "new-year-2027",
    title: "Neujahr 2027",
    subject: "Gottes Segen für 2027!",
    preview: newYearPreview,
    template: NewYear,
  },
];

export type Issue = Campaign & {
  count: number;
  published: boolean;
  monthly: boolean;
  legacy: boolean;
};
export async function catalog() {
  const [spans, stats] = await Promise.all([
    fetchMonthlySpans(),
    queue("list", {}),
  ]);
  const issues: Issue[] = [];
  function add(
    source: string,
    title: string,
    subject: string,
    preview: string,
    monthly: boolean,
    published = true,
    sent = "",
  ) {
    const stored = stats.campaigns.find((c) => c.source === source);
    const legacy = !!sent && (!stored || stored.state === "draft");
    issues.push({
      source,
      title,
      preview,
      subject,
      id: "",
      revision: 0,
      state: "draft",
      finished: "",
      optouts: 0,
      ...stored,
      ...(legacy ? { state: "done" as const, finished: sent } : {}),
      legacy,
      published,
      monthly,
      count: stats.active,
    });
  }
  for (const e of editions) add(e.source, e.title, e.subject, e.preview, false);
  for (const s of spans)
    add(
      "monthly-" + s.id,
      s.name,
      "Monatsmitteilungen " + s.name,
      "Monatsblatt " + s.name + " - Pfarre Emmaus am Wienerberg",
      true,
      !!s.publishedAt,
      s.newsletterSentAt,
    );
  for (const c of stats.campaigns)
    if (
      (c.source.startsWith("custom-") || c.state !== "draft") &&
      !issues.some((i) => i.id === c.id)
    )
      issues.push({
        ...c,
        legacy: false,
        published: c.source.startsWith("custom-"),
        monthly: c.source.startsWith("monthly-"),
        count: stats.active,
      });
  return {
    issues,
    totals: stats.totals,
    active: stats.active,
    enabled: enabled(),
  };
}
export async function draftSource(issue: Issue) {
  if (issue.id) {
    const stored = await queue("details", { id: issue.id });
    if (stored.html) return stored.html;
  }
  const edition = editions.find((e) => e.source === issue.source);
  if (edition)
    return extractContent(
      await render(edition.template({ preview: issue.preview })),
    );
  const { mail } = await monthlyMail(issue.title, issue.preview);
  return extractContent(await render(mail));
}

export async function build(issue: Issue, preview: string, content: string) {
  const html = await renderContent(content, preview);
  if (!issue.monthly) return { html, monthlyId: "", updated: "" };
  const record = await fetchMonthlyByName(issue.title);
  if (!record || issue.source !== "monthly-" + record.id)
    throw Error("Ausgabe geändert");
  return { html, monthlyId: record.id, updated: record.updated };
}
