import { pbFileUrl } from "@/util/pb-files";
import { pb } from "@/util/pocketbase";

const POSTS = "instagram_posts";
const ACCOUNT = "instagram_account";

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

export interface StoredToken {
  id: string;
  access_token: string;
  /** Empty while the expiry is unknown (token seeded from the env var). */
  expires: string;
  created: string;
}

export async function getStoredToken(): Promise<StoredToken | undefined> {
  const client = await pb();
  const page = await client.collection(ACCOUNT).getList<StoredToken>(1, 1);
  return page.items[0];
}

export async function saveToken(
  existing: StoredToken | undefined,
  token: { access_token: string; expires?: Date },
) {
  const client = await pb();
  const data = {
    access_token: token.access_token,
    expires: token.expires?.toISOString() ?? "",
  };
  return existing
    ? client.collection(ACCOUNT).update<StoredToken>(existing.id, data)
    : client.collection(ACCOUNT).create<StoredToken>(data);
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
