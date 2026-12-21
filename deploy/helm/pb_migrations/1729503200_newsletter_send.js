/// <reference path="../../../pb/pb_data/types.d.ts" />
/** `newsletter_send`: explicit permission to send newsletters. */
migrate(
  (app) => {
    const persons = app.findCollectionByNameOrId("persons");
    const field = persons.fields.getByName("competences");
    if (field.values.includes("newsletter_send")) return;
    field.values = [...field.values, "newsletter_send"];
    field.maxSelect = field.values.length;
    app.save(persons);
  },
  (app) => {
    const persons = app.findCollectionByNameOrId("persons");
    const field = persons.fields.getByName("competences");
    field.values = field.values.filter((value) => value !== "newsletter_send");
    field.maxSelect = field.values.length;
    app.save(persons);
  },
);
