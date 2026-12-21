/// <reference path="../../../pb/pb_data/types.d.ts" />
migrate(
  (app) => {
    const c = app.findCollectionByNameOrId("monthlies");
    for (const name of ["approvedAt", "requestedAt"])
      c.fields.add(new DateField({ name }));
    for (const name of [
      "reviewHash",
      "draftVersion",
      "publishedVersion",
      "publicationJobs",
    ])
      c.fields.add(new TextField({ name, max: 2000 }));
    c.fields.add(new JSONField({ name: "publishedData", maxSize: 5000000 }));
    app.save(c);
    // Already published issues retain their links and do not require a second approval.
    app
      .db()
      .newQuery(
        "UPDATE monthlies SET approvedAt=publishedAt,publishedData=data WHERE publishedAt!=''",
      )
      .execute();
  },
  (app) => {
    const c = app.findCollectionByNameOrId("monthlies");
    for (const name of [
      "approvedAt",
      "requestedAt",
      "reviewHash",
      "draftVersion",
      "publishedVersion",
      "publicationJobs",
      "publishedData",
    ])
      c.fields.removeByName(name);
    app.save(c);
  },
);
