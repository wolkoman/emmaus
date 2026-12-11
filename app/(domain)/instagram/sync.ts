import {
  fetchRecentMedia,
  previewImageUrl,
} from "@/domain/instagram/instagram-api";
import {
  createPost,
  deletePost,
  listStoredPosts,
  updatePost,
} from "@/domain/instagram/instagram-repo";

/** How many of the newest posts are kept in PocketBase. */
const KEEP = 12;

export async function downloadImage(url: string | undefined) {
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
export async function syncInstagram() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!token) return { configured: false as const };

  const media = await fetchRecentMedia(token, KEEP);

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
