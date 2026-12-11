/**
 * Calls to the Instagram API with Facebook Login (graph.facebook.com) for our
 * own account, with a system-user token. Setup: README, "Instagram".
 */

const API = "https://graph.facebook.com/v27.0";

export type InstagramMediaType = "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";

interface MediaChild {
  media_type: InstagramMediaType;
  media_url?: string;
  thumbnail_url?: string;
}

export interface InstagramMedia extends MediaChild {
  id: string;
  caption?: string;
  permalink: string;
  /** ISO 8601 with a `+0000` offset. */
  timestamp: string;
  children?: { data: MediaChild[] };
}

async function call<T>(path: string, params: Record<string, string>) {
  const response = await fetch(`${API}${path}?${new URLSearchParams(params)}`, {
    cache: "no-store",
  });
  const body = await response.json().catch(() => undefined);
  if (!response.ok) {
    throw new Error(
      `Instagram ${path} failed (${response.status}): ${
        body?.error?.message ?? "no error message"
      }`,
    );
  }
  return body as T;
}

/** The Instagram account linked to the Facebook Page the token can see. */
async function instagramAccountId(token: string) {
  const pages = await call<{
    data: { instagram_business_account?: { id: string } }[];
  }>("/me/accounts", {
    fields: "instagram_business_account",
    access_token: token,
  });
  const id = pages.data.find((page) => page.instagram_business_account)
    ?.instagram_business_account?.id;
  if (!id) throw new Error("No Instagram account linked to the token's Pages");
  return id;
}

/** Newest first. */
export async function fetchRecentMedia(token: string, limit: number) {
  const child = "media_type,media_url,thumbnail_url";
  const accountId = await instagramAccountId(token);
  const page = await call<{ data: InstagramMedia[] }>(`/${accountId}/media`, {
    fields: `id,caption,permalink,timestamp,${child},children{${child}}`,
    limit: String(limit),
    access_token: token,
  });
  return page.data;
}

/**
 * A still image for the post: the cover for videos and reels, the first
 * slide for carousels. Undefined when Instagram withholds the media (it does
 * for posts with copyrighted audio).
 */
export function previewImageUrl(media: InstagramMedia): string | undefined {
  const still = (m: MediaChild) =>
    m.thumbnail_url ?? (m.media_type === "VIDEO" ? undefined : m.media_url);
  return still(media) ?? media.children?.data.map(still).find(Boolean);
}
