import { pbFileUrl } from "@/util/pb-files";
import { pb } from "@/util/pocketbase";

const POSTS = "instagram_posts";

export interface InstagramPostRecord {
  id: string;
  ig_id: string;
  caption: string;
  media_type: string;
  permalink: string;
  posted: string;
  image: string;
}

export interface InstagramPost {
  id: string;
  caption: string;
  permalink: string;
  /** ISO date. */
  posted: string;
  imageUrl: string;
}

/** Newest first. */
export async function listStoredPosts(limit: number) {
  const client = await pb();
  const page = await client
    .collection(POSTS)
    .getList<InstagramPostRecord>(1, limit, { sort: "-posted" });
  return page.items;
}

export async function createPost(
  post: Omit<InstagramPostRecord, "id" | "image">,
  image: Blob | undefined,
) {
  const form = new FormData();
  for (const [key, value] of Object.entries(post)) form.set(key, value);
  if (image) {
    const extension = image.type.split("/")[1] ?? "jpg";
    form.set("image", image, `${post.ig_id}.${extension}`);
  }
  const client = await pb();
  await client.collection(POSTS).create(form);
}

export async function updatePost(
  id: string,
  changes: Partial<Pick<InstagramPostRecord, "caption" | "permalink">>,
) {
  const client = await pb();
  await client.collection(POSTS).update(id, changes);
}

export async function deletePost(id: string) {
  const client = await pb();
  await client.collection(POSTS).delete(id);
}

/** Posts that have an image, newest first, for display on the website. */
export async function latestPosts(limit: number): Promise<InstagramPost[]> {
  const client = await pb();
  const page = await client
    .collection(POSTS)
    .getList<InstagramPostRecord>(1, limit, {
      sort: "-posted",
      filter: "image != ''",
    });
  return page.items.map((record) => ({
    id: record.id,
    caption: record.caption,
    permalink: record.permalink,
    posted: new Date(record.posted.replace(" ", "T")).toISOString(),
    imageUrl: pbFileUrl(POSTS, record.id, record.image),
  }));
}

export interface AccountDay {
  day: string;
  followers: number;
  reach: number;
  views: number;
  total_interactions: number;
}

export interface PostInsights {
  ig_id: string;
  day: string;
  posted: string;
  permalink: string;
  product_type: string;
  reach: number;
  views: number;
  likes: number;
  comments: number;
  saved: number;
  shares: number;
}

export interface StoryInsights {
  ig_id: string;
  posted: string;
  permalink: string;
  media_type: string;
  reach: number;
  views: number;
  total_interactions: number;
  replies: number;
}

/** Newest first. */
export async function listAccountDays(limit: number) {
  const client = await pb();
  const page = await client
    .collection("instagram_account_days")
    .getList<AccountDay>(1, limit, { sort: "-day" });
  return page.items;
}

/** Each post's numbers as of the latest snapshot day, newest post first. */
export async function listLatestPostInsights() {
  const client = await pb();
  const posts = client.collection("instagram_media_days");
  const latest = await posts
    .getFirstListItem<PostInsights>("", { sort: "-day" })
    .catch(() => undefined);
  if (!latest) return [];
  return posts.getFullList<PostInsights>({
    filter: client.filter("day = {:day}", { day: latest.day }),
    sort: "-posted",
  });
}

/** Newest first. */
export async function listStoriesSince(since: Date) {
  const client = await pb();
  return client.collection("instagram_stories").getFullList<StoryInsights>({
    filter: client.filter("posted >= {:since}", { since }),
    sort: "-posted",
  });
}

export interface MeasuredMedia {
  ig_id: string;
  product_type: string;
  posted: string;
  permalink: string;
  caption: string;
  reach: number;
  /** Small thumbnail, empty without an image. */
  imageUrl: string;
}

/** Posts and stories published since the given instant that have a reach. */
export async function listMeasuredMediaSince(since: Date) {
  const client = await pb();
  const records = await client
    .collection("instagram_media")
    .getFullList<
      Omit<MeasuredMedia, "imageUrl"> & { id: string; image: string }
    >({
      filter: client.filter("posted >= {:since} && measured != ''", { since }),
      fields: "id,ig_id,product_type,posted,permalink,caption,reach,image",
      sort: "posted",
    });
  return records.map(({ id, image, ...record }) => ({
    ...record,
    imageUrl: image
      ? `${pbFileUrl("instagram_media", id, image)}?thumb=320x0`
      : "",
  }));
}
