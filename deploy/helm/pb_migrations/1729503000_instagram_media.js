/// <reference path="../../../node_modules/pocketbase/types.d.ts" />
/**
 * `instagram_media`: caption and a preview image for each post and story the
 * insights jobs (app/(domain)/instagram/insights.ts) have seen, for the
 * previews on /instagram-statistik. Stored here because Instagram's image
 * links expire and would make the browser contact Meta.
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
          { name: "caption", type: "text", max: 5000 },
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
