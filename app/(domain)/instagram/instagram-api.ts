/**
 * Calls to the Instagram API (Instagram Login flavour, graph.instagram.com)
 * for our own account. Setup of the Meta app and token: README, "Instagram".
 */

const API = "https://graph.instagram.com";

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

/** Newest first. */
export async function fetchRecentMedia(token: string, limit: number) {
  const child = "media_type,media_url,thumbnail_url";
  // The docs only describe the media list under the account id, not /me.
  const me = await call<{ user_id: string }>("/me", {
    fields: "user_id",
    access_token: token,
  });
  const page = await call<{ data: InstagramMedia[] }>(`/${me.user_id}/media`, {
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

/**
 * Trades a long-lived token for a new one valid for another 60 days.
 * Instagram refuses this for tokens younger than 24 hours or already expired.
 */
export async function refreshToken(token: string) {
  const result = await call<{ access_token: string; expires_in: number }>(
    "/refresh_access_token",
    { grant_type: "ig_refresh_token", access_token: token },
  );
  return { token: result.access_token, expiresInSeconds: result.expires_in };
}
