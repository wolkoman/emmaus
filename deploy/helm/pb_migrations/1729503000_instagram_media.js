/// <reference path="../../../node_modules/pocketbase/types.d.ts" />
/**
 * `instagram_media`: one row per post and story the insights jobs
 * (app/(domain)/instagram/insights.ts) have seen, with its latest reach,
 * caption and a preview image, for the plot on /instagram-statistik. The
 * image is stored because Instagram's links expire and would make the
 * browser contact Meta.
 *
 * API rules are superuser-only; the images are served publicly as files.
 */
migrate(
  (app) => {
    app.save(
      new Collection({
        type: "base",
        name: "instagram_media",
        listRule: null,
        viewRule: null,
        createRule: null,
        updateRule: null,
        deleteRule: null,
        fields: [
          { name: "ig_id", type: "text", required: true, max: 64 },
          { name: "product_type", type: "text", max: 32 },
          { name: "posted", type: "date", required: true },
          { name: "permalink", type: "url" },
          { name: "caption", type: "text", max: 5000 },
          { name: "reach", type: "number", onlyInt: true },
          { name: "measured", type: "date" },
          {
            name: "image",
            type: "file",
            maxSelect: 1,
            maxSize: 15000000,
            mimeTypes: ["image/jpeg", "image/png", "image/webp"],
            thumbs: ["320x0"],
          },
          { name: "created", type: "autodate", onCreate: true },
          { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
        ],
        indexes: [
          "CREATE UNIQUE INDEX idx_instagram_media_ig_id ON instagram_media (ig_id)",
          "CREATE INDEX idx_instagram_media_posted ON instagram_media (posted)",
        ],
      }),
    );
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId("instagram_media"));
    } catch (_) {
      // Collection may not exist.
    }
  },
);
