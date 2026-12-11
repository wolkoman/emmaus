/// <reference path="../../../node_modules/pocketbase/types.d.ts" />
/**
 * Instagram connection (app/(domain)/instagram).
 *
 * `instagram_posts`: copy of our newest Instagram posts, written by the
 * instagram-sync cron. The website shows these instead of calling Instagram,
 * and the image is stored here because Instagram's own image links expire
 * and would make every visitor's browser contact Meta.
 *
 * `instagram_account`: one record with the current access token. Instagram
 * tokens run out after 60 days and are replaced by the sync, so the token
 * can't live in an env var alone.
 *
 * API rules are superuser-only; the post images are still served publicly
 * as files.
 */
migrate(
  (app) => {
    const posts = new Collection({
      type: "base",
      name: "instagram_posts",
      listRule: null,
      viewRule: null,
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        { name: "ig_id", type: "text", required: true, max: 64 },
        { name: "caption", type: "text", max: 5000 },
        { name: "media_type", type: "text", max: 32 },
        { name: "permalink", type: "url", required: true },
        { name: "posted", type: "date", required: true },
        {
          name: "image",
          type: "file",
          maxSelect: 1,
          maxSize: 15000000,
          mimeTypes: ["image/jpeg", "image/png", "image/webp"],
        },
        { name: "created", type: "autodate", onCreate: true },
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
      ],
      indexes: [
        "CREATE UNIQUE INDEX idx_instagram_posts_ig_id ON instagram_posts (ig_id)",
        "CREATE INDEX idx_instagram_posts_posted ON instagram_posts (posted)",
      ],
    });
    app.save(posts);

    const account = new Collection({
      type: "base",
      name: "instagram_account",
      listRule: null,
      viewRule: null,
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        { name: "access_token", type: "text", required: true, max: 1000 },
        // Empty until the first successful refresh tells us the expiry.
        { name: "expires", type: "date" },
        { name: "created", type: "autodate", onCreate: true },
        { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
      ],
    });
    app.save(account);
  },
  (app) => {
    for (const name of ["instagram_posts", "instagram_account"]) {
      try {
        app.delete(app.findCollectionByNameOrId(name));
      } catch (_) {
        // Collection may not exist.
      }
    }
  },
);
