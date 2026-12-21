// Private queue tables are only accessed by the superuser-only newsletter hook.
// No click events, subscriber URLs or recipient addresses in campaign history.
migrate(
  (app) => {
    for (const sql of [
      `CREATE TABLE nl_campaign (
      id TEXT PRIMARY KEY, source TEXT NOT NULL UNIQUE, title TEXT NOT NULL,
      subject TEXT NOT NULL, preview TEXT NOT NULL, revision INTEGER DEFAULT 1,
      state TEXT DEFAULT 'draft', finished TEXT DEFAULT '',
      html TEXT DEFAULT '', plain TEXT DEFAULT '', optouts INTEGER DEFAULT 0
    )`,
      `CREATE TABLE nl_delivery (
      id INTEGER PRIMARY KEY AUTOINCREMENT, campaign TEXT NOT NULL, member TEXT NOT NULL,
      state TEXT DEFAULT 'waiting',
      claimed TEXT DEFAULT '', code INTEGER DEFAULT 0
    )`,
      "CREATE UNIQUE INDEX nl_member ON nl_delivery(campaign,member) WHERE member != ''",
      "CREATE INDEX nl_pending ON nl_delivery(campaign,state)",
      `CREATE TABLE nl_link (
      campaign TEXT NOT NULL, position INTEGER NOT NULL, url TEXT NOT NULL, clicks INTEGER DEFAULT 0,
      PRIMARY KEY(campaign,position)
    )`,
      `CREATE TABLE nl_optout (member TEXT PRIMARY KEY, token TEXT NOT NULL UNIQUE)`,
    ])
      app.db().newQuery(sql).execute();
  },
  (app) => {
    for (const table of ["nl_optout", "nl_link", "nl_delivery", "nl_campaign"])
      app
        .db()
        .newQuery("DROP TABLE " + table)
        .execute();
  },
);
