import {
  fetchAccountInsights,
  fetchFollowersCount,
  fetchLiveStories,
  fetchMediaInsights,
  fetchMediaSummaries,
  MediaSummary,
  previewImageUrl,
} from "@/domain/instagram/instagram-api";
import { downloadImage } from "@/domain/instagram/sync";
import { pb } from "@/util/pocketbase";

const ACCOUNT_METRICS = [
  "reach",
  "views",
  "accounts_engaged",
  "total_interactions",
  "likes",
  "comments",
  "saves",
  "shares",
  "profile_links_taps",
] as const;
const POST_METRICS = [
  "reach",
  "views",
  "likes",
  "comments",
  "saved",
  "shares",
  "total_interactions",
] as const;
const STORY_METRICS = [
  "reach",
  "views",
  "shares",
  "replies",
  "follows",
  "profile_visits",
  "total_interactions",
] as const;

/** Meta may deliver account numbers up to 48 hours late. */
const ACCOUNT_DAYS_BACK = 3;
/** Posts younger than this get a row per day. */
const POST_MAX_AGE_DAYS = 60;
/** Older posts up to this age are measured once, for the reach plot. */
const BACKFILL_MAX_AGE_DAYS = 365;
/** Keeps a run well inside the CronJob's time limit; the rest follows. */
const BACKFILL_PER_RUN = 100;
const DAY_MS = 24 * 60 * 60 * 1000;
const TIME_ZONE = "Europe/Vienna";

/** `YYYY-MM-DD` in Vienna. */
function viennaDay(date: Date) {
  return date.toLocaleDateString("sv-SE", { timeZone: TIME_ZONE });
}

/** The instant a Vienna day starts. */
function viennaMidnight(day: string) {
  const utc = new Date(`${day}T00:00:00Z`);
  const offset = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    timeZoneName: "longOffset",
  })
    .formatToParts(utc)
    .find((part) => part.type === "timeZoneName")!
    .value.match(/([+-])(\d{2}):(\d{2})/);
  const minutes = offset
    ? (offset[1] === "-" ? -1 : 1) * (+offset[2] * 60 + +offset[3])
    : 0;
  return new Date(utc.getTime() - minutes * 60_000);
}

function addDays(day: string, days: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function upsert(
  collection: string,
  filter: string,
  params: Record<string, string>,
  data: Record<string, unknown>,
) {
  const client = await pb();
  const records = client.collection(collection);
  const existing = await records
    .getFirstListItem(client.filter(filter, params))
    .catch(() => undefined);
  if (existing) await records.update(existing.id, data);
  else await records.create(data);
}

interface StoredMedia {
  id: string;
  ig_id: string;
  image: string;
  measured: string;
}

async function storedMedia() {
  const client = await pb();
  const records = await client
    .collection("instagram_media")
    .getFullList<StoredMedia>({ fields: "id,ig_id,image,measured" });
  return new Map(records.map((record) => [record.ig_id, record]));
}

/**
 * The item's row for /instagram-statistik: its latest reach, caption and a
 * preview image. The image is downloaded once; a missing one is tried again.
 */
async function storeMedia(
  media: MediaSummary,
  reach: number | undefined,
  existing: StoredMedia | undefined,
) {
  const form = new FormData();
  form.set("ig_id", media.id);
  form.set("product_type", media.media_product_type);
  form.set("posted", new Date(media.timestamp).toISOString());
  form.set("permalink", media.permalink ?? "");
  form.set("caption", media.caption ?? "");
  if (reach !== undefined) {
    form.set("reach", String(reach));
    form.set("measured", new Date().toISOString());
  }
  if (!existing?.image) {
    const image = await downloadImage(previewImageUrl(media));
    if (image) {
      const extension = image.type.split("/")[1] ?? "jpg";
      form.set("image", image, `${media.id}.${extension}`);
    }
  }
  const client = await pb();
  const records = client.collection("instagram_media");
  if (existing) await records.update(existing.id, form);
  else await records.create(form);
}

function mediaFields(media: MediaSummary) {
  return {
    ig_id: media.id,
    media_type: media.media_type,
    permalink: media.permalink ?? "",
    posted: new Date(media.timestamp).toISOString(),
  };
}

function token() {
  return process.env.INSTAGRAM_ACCESS_TOKEN;
}

/**
 * Daily: account totals for the last few days, and today's totals for every
 * recent post. A failing post is logged and skipped, not fatal.
 */
export async function snapshotDailyInsights(now = new Date()) {
  const accessToken = token();
  if (!accessToken) return { configured: false as const };

  const today = viennaDay(now);
  const yesterday = addDays(today, -1);
  for (let back = 1; back <= ACCOUNT_DAYS_BACK; back++) {
    const day = addDays(today, -back);
    const values = await fetchAccountInsights(
      accessToken,
      ACCOUNT_METRICS,
      viennaMidnight(day),
      viennaMidnight(addDays(day, 1)),
    );
    // Taken in the morning, so it stands for the end of yesterday.
    const followers =
      day === yesterday
        ? { followers: await fetchFollowersCount(accessToken) }
        : {};
    await upsert(
      "instagram_account_days",
      "day = {:day}",
      { day },
      { day, ...values, ...followers },
    );
  }

  const all = await fetchMediaSummaries(
    accessToken,
    new Date(now.getTime() - BACKFILL_MAX_AGE_DAYS * DAY_MS),
  );
  const recentFrom = now.getTime() - POST_MAX_AGE_DAYS * DAY_MS;
  const posts = all.filter(
    (media) => new Date(media.timestamp).getTime() >= recentFrom,
  );
  const stored = await storedMedia();
  let failed = 0;
  for (const post of posts) {
    try {
      const values = await fetchMediaInsights(
        accessToken,
        post.id,
        POST_METRICS,
      );
      await upsert(
        "instagram_media_days",
        "ig_id = {:id} && day = {:day}",
        { id: post.id, day: today },
        {
          day: today,
          ...mediaFields(post),
          product_type: post.media_product_type,
          ...values,
        },
      );
      await storeMedia(post, values.reach, stored.get(post.id));
    } catch (error) {
      failed++;
      console.error(`Instagram insights for post ${post.id} failed`, error);
    }
  }

  const unmeasured = all.filter(
    (media) =>
      new Date(media.timestamp).getTime() < recentFrom &&
      !stored.get(media.id)?.measured,
  );
  const backfill = unmeasured.slice(0, BACKFILL_PER_RUN);
  for (const post of backfill) {
    try {
      const { reach } = await fetchMediaInsights(accessToken, post.id, [
        "reach",
      ]);
      await storeMedia(post, reach, stored.get(post.id));
    } catch (error) {
      failed++;
      console.error(`Instagram backfill for post ${post.id} failed`, error);
    }
  }
  return {
    configured: true as const,
    days: ACCOUNT_DAYS_BACK,
    posts: posts.length,
    backfilled: backfill.length,
    backfillLeft: unmeasured.length - backfill.length,
    failed,
  };
}

/**
 * Hourly: latest totals of the live stories, since Meta drops story numbers
 * once the story expires after 24 hours.
 */
export async function snapshotStoryInsights() {
  const accessToken = token();
  if (!accessToken) return { configured: false as const };

  const stories = await fetchLiveStories(accessToken);
  const stored = await storedMedia();
  let withoutInsights = 0;
  for (const story of stories) {
    // Meta refuses insights for stories with fewer than 5 viewers.
    const values = await fetchMediaInsights(
      accessToken,
      story.id,
      STORY_METRICS,
    ).catch((error) => {
      withoutInsights++;
      console.warn(`Instagram insights for story ${story.id} failed`, error);
      return {} as Record<string, number>;
    });
    await upsert(
      "instagram_stories",
      "ig_id = {:id}",
      { id: story.id },
      { ...mediaFields(story), ...values },
    );
    await storeMedia(story, values.reach, stored.get(story.id)).catch((error) =>
      console.error(`Instagram preview for story ${story.id} failed`, error),
    );
  }
  return {
    configured: true as const,
    stories: stories.length,
    withoutInsights,
  };
}
