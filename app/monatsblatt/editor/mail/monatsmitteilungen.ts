import { fetchMonthlyByName } from "@/domain/monthly/monthly-repo";
import { formatDate } from "@/app/(shared)/Localization";
import {
  editorialDeadline,
  evangelienDays,
  ISSUE_CONTENT_MAIL,
} from "@/app/monatsblatt/FlyerTiles";
import { screenTiles } from "@/app/monatsblatt/content";
import { LETTER_TITLE } from "@/app/monatsblatt/letter";
import { MonthlyData } from "@/app/monatsblatt/editor/store";
import { liturgyDayName } from "@/domain/liturgy/liturgy-order";
import { loadCachedLiturgyData } from "@/domain/liturgy/liturgy-loading";
import { removeImageTags } from "@/app/(shared)/removeImgTags";
import MonthlyNewsletter from "@/emails/monthly-newsletter";
import { Liturgy } from "@/domain/liturgy/liturgy-data";
import sanitize from "sanitize-html";

/** Article bodies are editor HTML; keep only what mail clients handle well. */
function mailHtml(html: string): string {
  return sanitize(removeImageTags(html), {
    allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li"],
    allowedAttributes: {},
  });
}

function escapeHtml(text: string): string {
  return sanitize(text, { allowedTags: [], allowedAttributes: {} });
}

/**
 * The issue's content as mail sections, in flyer reading order. Tiles that
 * only work on paper are already filtered out by `screenTiles`; the remaining
 * types are flattened into HTML here because mail clients need inline markup
 * rather than the print components.
 */
function newsletterSections(
  data: MonthlyData,
  liturgies: Liturgy[],
): { title?: string; body: string }[] {
  return screenTiles(data.tiles).flatMap((tile) => {
    switch (tile.type) {
      case "ARTICLE":
        return [{ title: tile.title, body: mailHtml(tile.text) }];
      case "LETTER":
        if (!data.letter?.text) return [];
        return [{ title: LETTER_TITLE, body: mailHtml(data.letter.text) }];
      case "EVANGELIEN": {
        const days = evangelienDays(data.events, liturgies);
        if (!days.length) return [];
        return [
          {
            title: "Evangelien des Monats",
            body: days
              .map(
                ({ date, liturgy }) =>
                  `<p>${escapeHtml(
                    formatDate(date, {
                      weekday: "short",
                      day: "2-digit",
                      month: "2-digit",
                    }),
                  )} <strong>${escapeHtml(liturgy.evangelium ?? "")}</strong> ${escapeHtml(
                    liturgyDayName(liturgy),
                  )}</p>`,
              )
              .join(""),
          },
        ];
      }
      case "GEBETSANLIEGEN":
        if (!data.papalIntention?.text) return [];
        return [
          {
            title: "Gebetsanliegen des Papstes",
            body:
              `<p><strong>${escapeHtml(data.papalIntention.title)}</strong></p>` +
              `<p><em>${escapeHtml(data.papalIntention.text)}</em></p>`,
          },
        ];
      case "INSTAGRAM":
        return [
          {
            title: "Folgen Sie uns auf Instagram",
            body: '<p>Fotos und Neuigkeiten aus dem Pfarrleben: <a href="https://instagram.com/pfarreemmaus">@pfarreemmaus</a></p>',
          },
        ];
      case "IMAGE":
        if (!tile.url) return [];
        return [
          {
            body: `<img src="${tile.url}" alt="" style="max-width:100%;border-radius:6px" />`,
          },
        ];
      default:
        return [];
    }
  });
}

export async function monthlyMail(name: string, preview: string) {
  const [record, liturgies] = await Promise.all([
    fetchMonthlyByName(name),
    loadCachedLiturgyData(),
  ]);
  if (!record) throw new Error(`Ausgabe "${name}" nicht gefunden`);
  const data = record.data as MonthlyData;
  const deadline = editorialDeadline(data.month);

  const mail = MonthlyNewsletter({
    preview,
    title: record.name,
    coverText: data.coverText || undefined,
    sections: newsletterSections(data, liturgies),
    events: (data.events ?? []).map((event) => ({
      date: formatDate(event.date),
      time: event.time,
      summary: event.summary,
      description: event.customEventDescription ?? event.description,
    })),
    deadline: deadline
      ? formatDate(deadline, { weekday: "long", day: "numeric", month: "long" })
      : undefined,
    contactMail: ISSUE_CONTENT_MAIL,
  });

  return { record, mail };
}
