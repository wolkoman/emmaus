import {
  fetchRecentMedia,
  previewImageUrl,
  refreshToken,
} from "@/domain/instagram/instagram-api";
import {
  createPost,
  deletePost,
  getStoredToken,
  listStoredPosts,
  saveToken,
  StoredToken,
  updatePost,
} from "@/domain/instagram/instagram-repo";

/** How many of the newest posts are kept in PocketBase. */
const KEEP = 12;
const DAY = 24 * 60 * 60 * 1000;
/** Tokens live 60 days; renewing this early leaves weeks to notice a failure. */
const REFRESH_WHEN_LEFT = 30 * DAY;

/**
 * The stored token, renewed when it is due. A token from
 * `INSTAGRAM_ACCESS_TOKEN` is taken when nothing is stored yet, or when the
 * stored one stopped working and a new one was put into the env var.
 */
async function currentToken(now: Date): Promise<StoredToken | undefined> {
  let stored = await getStoredToken();
  const seed = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!stored) {
    if (!seed) return undefined;
    stored = await saveToken(undefined, { access_token: seed });
  }

  const expires = stored.expires ? Date.parse(stored.expires) : undefined;
  // Unknown expiry (fresh seed): Instagram rejects a refresh in the first
  // 24 hours, so wait until the record is a day old.
  const due = expires
    ? expires - now.getTime() < REFRESH_WHEN_LEFT
    : now.getTime() - Date.parse(stored.created) > DAY;
  if (!due) return stored;

  try {
    const fresh = await refreshToken(stored.access_token);
    return await saveToken(stored, {
      access_token: fresh.token,
      expires: new Date(now.getTime() + fresh.expiresInSeconds * 1000),
    });
  } catch (error) {
    // Keep going with the old token; it may still be valid for weeks.
    console.error("Instagram token refresh failed", error);
    return stored;
  }
}

async function downloadImage(url: string | undefined) {
  if (!url) return undefined;
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) return undefined;
  const blob = await response.blob();
  return blob.type.startsWith("image/") ? blob : undefined;
}

/**
 * Mirrors our newest Instagram posts into PocketBase: adds new ones, follows
 * caption edits and removes posts that were deleted on Instagram.
 */
export async function syncInstagram(now = new Date()) {
  let token = await currentToken(now);
  if (!token) return { configured: false as const };

  let media;
  try {
    media = await fetchRecentMedia(token.access_token, KEEP);
  } catch (error) {
    const seed = process.env.INSTAGRAM_ACCESS_TOKEN;
    if (!seed || seed === token.access_token) throw error;
    // The stored token is dead and a replacement was configured.
    media = await fetchRecentMedia(seed, KEEP);
    token = await saveToken(token, { access_token: seed });
  }

  const stored = await listStoredPosts(200);
  const storedByIgId = new Map(stored.map((post) => [post.ig_id, post]));
  const result = {
    configured: true as const,
    added: 0,
    updated: 0,
    removed: 0,
  };

  for (const item of media) {
    const caption = item.caption ?? "";
    const existing = storedByIgId.get(item.id);
    if (!existing) {
      await createPost(
        {
          ig_id: item.id,
          caption,
          media_type: item.media_type,
          permalink: item.permalink,
          posted: new Date(item.timestamp).toISOString(),
        },
        await downloadImage(previewImageUrl(item)),
      );
      result.added++;
    } else if (
      existing.caption !== caption ||
      existing.permalink !== item.permalink
    ) {
      await updatePost(existing.id, { caption, permalink: item.permalink });
      result.updated++;
    }
  }

  // Everything Instagram no longer lists among the newest: deleted there, or
  // simply pushed out of the window we keep.
  const current = new Set(media.map((item) => item.id));
  for (const post of stored) {
    if (current.has(post.ig_id)) continue;
    await deletePost(post.id);
    result.removed++;
  }
  return result;
}
