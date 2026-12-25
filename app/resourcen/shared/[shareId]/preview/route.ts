import { getSharedGallery, sharePreview } from "../sharedGallery";

const SITE_URL = "https://www.emmaus.wien";

const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/**
 * What link-preview bots get instead of the gallery page (see `proxy.ts`).
 * The page streams its og tags into the body, where WhatsApp doesn't look.
 */
export async function GET(
  _request: Request,
  props: { params: Promise<{ shareId: string }> },
) {
  const { shareId } = await props.params;
  const gallery = await getSharedGallery(shareId);
  if (!gallery) return new Response("Not found", { status: 404 });

  const { title, description, image } = sharePreview(gallery);
  const og: Record<string, string | number | undefined> = {
    "og:type": "website",
    "og:site_name": "Pfarre Emmaus am Wienerberg",
    "og:locale": "de_AT",
    "og:url": `${SITE_URL}/resourcen/shared/${encodeURIComponent(shareId)}`,
    "og:title": title,
    "og:description": description,
    "og:image": image && `${SITE_URL}${image.url}`,
    "og:image:width": image?.width,
    "og:image:height": image?.height,
  };
  const tags = Object.entries(og)
    .filter(([, value]) => value !== undefined)
    .map(
      ([property, value]) =>
        `<meta property="${property}" content="${escapeHtml(String(value))}">`,
    )
    .join("\n");

  return new Response(
    `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="robots" content="noindex, nofollow">
<meta name="twitter:card" content="summary_large_image">
${tags}
</head>
<body></body>
</html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}
