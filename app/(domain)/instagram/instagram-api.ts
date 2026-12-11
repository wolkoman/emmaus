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

export interface MediaSummary extends MediaChild {
  id: string;
  caption?: string;
  /** FEED, REELS or STORY. */
  media_product_type: string;
  permalink?: string;
  timestamp: string;
  children?: { data: MediaChild[] };
}

const STILL_FIELDS = "media_type,media_url,thumbnail_url";
const SUMMARY_FIELDS = `id,caption,media_product_type,permalink,timestamp,${STILL_FIELDS}`;

/** Posts published since the given instant, newest first. */
export async function fetchMediaSummaries(token: string, since: Date) {
  const accountId = await instagramAccountId(token);
  const media: MediaSummary[] = [];
  let after: string | undefined;
  do {
    const page = await call<{
      data: MediaSummary[];
      paging?: { cursors?: { after?: string }; next?: string };
    }>(`/${accountId}/media`, {
      fields: `${SUMMARY_FIELDS},children{${STILL_FIELDS}}`,
      limit: "100",
      access_token: token,
      ...(after ? { after } : {}),
    });
    const recent = page.data.filter(
      (item) => new Date(item.timestamp) >= since,
    );
    media.push(...recent);
    after =
      recent.length === page.data.length && page.paging?.next
        ? page.paging.cursors?.after
        : undefined;
  } while (after);
  return media;
}

/** Stories that are live right now. */
export async function fetchLiveStories(token: string) {
  const accountId = await instagramAccountId(token);
  const page = await call<{ data: MediaSummary[] }>(`/${accountId}/stories`, {
    fields: SUMMARY_FIELDS,
    access_token: token,
  });
  return page.data;
}

export async function fetchFollowersCount(token: string) {
  const accountId = await instagramAccountId(token);
  const user = await call<{ followers_count: number }>(`/${accountId}`, {
    fields: "followers_count",
    access_token: token,
  });
  return user.followers_count;
}

interface InsightsResponse {
  data: {
    name: string;
    total_value?: { value: number };
    values?: { value: number }[];
  }[];
}

/** Metrics Meta leaves out (no data) are missing from the result. */
function insightValues(response: InsightsResponse) {
  const result: Record<string, number> = {};
  for (const metric of response.data) {
    const value = metric.total_value?.value ?? metric.values?.[0]?.value;
    if (typeof value === "number") result[metric.name] = value;
  }
  return result;
}

/** Account totals between two instants, e.g. one day. */
export async function fetchAccountInsights(
  token: string,
  metrics: readonly string[],
  since: Date,
  until: Date,
) {
  const accountId = await instagramAccountId(token);
  const response = await call<InsightsResponse>(`/${accountId}/insights`, {
    metric: metrics.join(","),
    period: "day",
    metric_type: "total_value",
    since: String(Math.floor(since.getTime() / 1000)),
    until: String(Math.floor(until.getTime() / 1000)),
    access_token: token,
  });
  return insightValues(response);
}

/** Lifetime totals of a post or story. */
export async function fetchMediaInsights(
  token: string,
  mediaId: string,
  metrics: readonly string[],
) {
  const response = await call<InsightsResponse>(`/${mediaId}/insights`, {
    metric: metrics.join(","),
    access_token: token,
  });
  return insightValues(response);
}

/**
 * A still image for the post: the cover for videos and reels, the first
 * slide for carousels. Undefined when Instagram withholds the media (it does
 * for posts with copyrighted audio).
 */
export function previewImageUrl(
  media: MediaChild & { children?: { data: MediaChild[] } },
): string | undefined {
  const still = (m: MediaChild) =>
    m.thumbnail_url ?? (m.media_type === "VIDEO" ? undefined : m.media_url);
  return still(media) ?? media.children?.data.map(still).find(Boolean);
}
