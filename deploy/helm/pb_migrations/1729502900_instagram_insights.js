/// <reference path="../../../node_modules/pocketbase/types.d.ts" />
/**
 * Instagram insights snapshots (app/(domain)/instagram/insights.ts), kept
 * because Meta only returns account numbers for a recent window and story
 * numbers only while the story is live.
 *
 * - `instagram_account_days`: account totals per day (Europe/Vienna).
 * - `instagram_media_days`: a post's lifetime totals as of each day.
 * - `instagram_stories`: a story's latest totals, refreshed while it is live.
 *
 * API rules are superuser-only.
 */
const count = (name) => ({ name, type: "number", onlyInt: true });

const media = [
  { name: "ig_id", type: "text", required: true, max: 64 },
  { name: "media_type", type: "text", max: 32 },
  { name: "permalink", type: "url" },
  { name: "posted", type: "date", required: true },
];

const timestamps = [
  { name: "created", type: "autodate", onCreate: true },
  { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
];

const collection = (name, fields, indexes) =>
  new Collection({
    type: "base",
    name,
    listRule: null,
    viewRule: null,
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [...fields, ...timestamps],
    indexes,
  });

const NAMES = [
  "instagram_account_days",
  "instagram_media_days",
  "instagram_stories",
];

migrate(
  (app) => {
    app.save(
      collection(
        "instagram_account_days",
        [
          { name: "day", type: "text", required: true, pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
          count("followers"),
          count("reach"),
          count("views"),
          count("accounts_engaged"),
          count("total_interactions"),
          count("likes"),
          count("comments"),
          count("saves"),
          count("shares"),
          count("profile_links_taps"),
        ],
        [
          "CREATE UNIQUE INDEX idx_instagram_account_days_day ON instagram_account_days (day)",
        ],
      ),
    );
    app.save(
      collection(
        "instagram_media_days",
        [
          { name: "day", type: "text", required: true, pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
          ...media,
          { name: "product_type", type: "text", max: 32 },
          count("reach"),
          count("views"),
          count("likes"),
          count("comments"),
          count("saved"),
          count("shares"),
          count("total_interactions"),
        ],
        [
          "CREATE UNIQUE INDEX idx_instagram_media_days_ig_id_day ON instagram_media_days (ig_id, day)",
          "CREATE INDEX idx_instagram_media_days_day ON instagram_media_days (day)",
        ],
      ),
    );
    app.save(
      collection(
        "instagram_stories",
        [
          ...media,
          count("reach"),
          count("views"),
          count("shares"),
          count("replies"),
          count("follows"),
          count("profile_visits"),
          count("total_interactions"),
        ],
        [
          "CREATE UNIQUE INDEX idx_instagram_stories_ig_id ON instagram_stories (ig_id)",
        ],
      ),
    );
  },
  (app) => {
    for (const name of NAMES) {
      try {
        app.delete(app.findCollectionByNameOrId(name));
      } catch (_) {
        // Collection may not exist.
      }
    }
  },
);
