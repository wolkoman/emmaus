routerAdd(
  "POST",
  "/api/emmaus-monthly/{op}",
  (e) => {
    const op = e.request.pathValue("op");
    const b = e.requestInfo().body;
    e.app.runInTransaction((tx) => {
      const issue = tx.findRecordById("monthlies", b.id);
      const conflict = () => {
        throw new BadRequestError("Monthly changed");
      };
      const approved = !!issue.getString("approvedAt");
      const hash = issue.getString("reviewHash");
      const now = new Date();
      const pending =
        hash &&
        Date.parse(issue.getString("requestedAt").replace(" ", "T")) +
          7 * 86400000 >
          now.getTime();
      if (op === "cancel") {
        if (!hash || hash !== b.hash || approved) conflict();
        issue.set("reviewHash", "");
        issue.set("requestedAt", "");
      } else {
        if (!b.version || issue.getString("draftVersion") !== b.version)
          conflict();
        if (op === "request") {
          if (approved || pending || !b.hash) conflict();
          issue.set("reviewHash", b.hash);
          issue.set("requestedAt", now.toISOString());
        } else if (op === "approve") {
          if (approved || !pending || hash !== b.hash) conflict();
          issue.set("reviewHash", "");
          issue.set("approvedAt", now.toISOString());
          issue.set("draftVersion", $security.randomString(48));
        } else if (op === "register") {
          if (
            !approved ||
            !b.base ||
            !Array.isArray(b.ids) ||
            ![2, 3].includes(b.ids.length)
          )
            conflict();
          issue.set(
            "publicationJobs",
            JSON.stringify({ ids: b.ids, base: b.base }),
          );
        } else throw new NotFoundError();
      }
      tx.save(issue);
      if (op === "register")
        require(__hooks + "/monthly-publication.js")(tx, issue);
    });
    return e.json(200, { ok: true });
  },
  $apis.requireSuperuserAuth(),
);

onRecordAfterUpdateSuccess((e) => {
  e.next();
  if (!["done", "error"].includes(e.record.getString("status"))) return;
  e.app.runInTransaction((tx) => {
    const issues = tx.findRecordsByFilter(
      "monthlies",
      "publicationJobs ~ {:job}",
      "",
      0,
      0,
      { job: e.record.id },
    );
    for (const issue of issues)
      require(__hooks + "/monthly-publication.js")(tx, issue);
  });
}, "renders");
