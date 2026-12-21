import { slugifyTitle } from "@/app/(shared)/slugify";
import { Links } from "@/app/(shared)/Links";

// Source keys never change, even after renaming an issue.
export function issueSlug(source: string) {
  if (source === "christmas-2026") return "weihnachten-2026";
  if (source === "new-year-2027") return "neujahr-2027";
  return source
    .replace(/^monthly-/, "monatsblatt-")
    .replace(/^custom-/, "ausgabe-");
}
export function issuePath(source: string) {
  return Links.Newsletter + "/" + encodeURIComponent(issueSlug(source));
}

export function draftSourceKey(title: string, id: string) {
  const slug = slugifyTitle(title).slice(0, 55).replace(/-$/, "");
  return "custom-" + slug + "-" + id.slice(0, 12);
}
