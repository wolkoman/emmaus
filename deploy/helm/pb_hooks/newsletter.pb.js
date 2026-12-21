// Keep the read/check/write operations inside SQLite transactions even when
// multiple editors or requests overlap.
routerAdd(
  "POST",
  "/api/emmaus-newsletter/{op}",
  (e) => {
    const op = e.request.pathValue("op");
    const b = e.requestInfo().body;
    const now = new Date().toISOString();
    let result = { ok: true };
    e.app.runInTransaction((tx) => {
      const query = (sql, args) =>
        tx
          .db()
          .newQuery(sql)
          .bind(args || {});
      const run = (sql, args) => query(sql, args).execute().rowsAffected();
      const rows = (sql, shape, args) => {
        const list = arrayOf(new DynamicModel(shape));
        query(sql, args).all(list);
        return list;
      };
      const conflict = () => {
        throw new BadRequestError("Newsletter changed");
      };
      const active = "active=1 AND trim(mail)!=''";
      const audience = `SELECT min(id) AS member FROM newsletter WHERE ${active} GROUP BY lower(trim(mail))`;
      const count = () =>
        rows("SELECT count(*) AS total FROM (" + audience + ")", {
          total: 0,
        })[0].total;
      const meta = {
        id: "",
        source: "",
        title: "",
        subject: "",
        preview: "",
        state: "",
        finished: "",
        revision: 0,
        optouts: 0,
      };
      if (op === "list") {
        result = {
          active: count(),
          campaigns: rows(
            "SELECT id,source,title,subject,preview,state,finished,revision,optouts FROM nl_campaign ORDER BY finished DESC",
            meta,
          ),
          totals: rows(
            "SELECT campaign,state,count(*) AS total FROM nl_delivery GROUP BY campaign,state",
            { campaign: "", state: "", total: 0 },
          ),
        };
      } else if (op === "details") {
        const args = { id: b.id };
        result = {
          html: rows(
            "SELECT html FROM nl_campaign WHERE id={:id}",
            { html: "" },
            args,
          )[0].html,
          links: rows(
            "SELECT url,clicks FROM nl_link WHERE campaign={:id} ORDER BY position",
            { url: "", clicks: 0 },
            args,
          ),
        };
      } else if (op === "save" || op === "start") {
        const key = {
          source: b.source,
          subject: b.subject,
          preview: b.preview,
          title: b.title,
        };
        if (b.revision === 0) {
          run(
            "INSERT INTO nl_campaign(id,source,title,subject,preview) VALUES({:id},{:source},{:title},{:subject},{:preview})",
            Object.assign({ id: b.id }, key),
          );
        } else if (
          !run(
            `UPDATE nl_campaign SET subject={:subject},preview={:preview},title={:title},revision=revision+1
          WHERE source={:source} AND id={:id} AND state='draft' AND revision={:revision}`,
            Object.assign({ id: b.id, revision: b.revision }, key),
          )
        )
          conflict();
        // Drafts hold editorial HTML. Sending replaces it with the immutable
        // full email, including shared layout and campaign links.
        if (op === "save") {
          run("UPDATE nl_campaign SET html={:content} WHERE id={:id}", {
            id: b.id,
            content: b.content || "",
          });
        } else {
          if (
            b.monthlyId &&
            !run(
              "UPDATE monthlies SET newsletterSentAt={:stamp} WHERE id={:id} AND publishedAt!='' AND newsletterSentAt='' AND updated={:updated}",
              {
                id: b.monthlyId,
                updated: b.updated,
                stamp: now.replace("T", " "),
              },
            )
          )
            conflict();
          const n = run(
            `INSERT INTO nl_delivery(campaign,member) SELECT {:id},member FROM (${audience})`,
            { id: b.id },
          );
          if (!n || n !== b.count) conflict();
          run(
            "UPDATE nl_campaign SET state='running',html={:html},plain={:plain} WHERE id={:id}",
            { id: b.id, html: b.html, plain: b.plain },
          );
          b.urls.forEach((url, position) =>
            run(
              "INSERT INTO nl_link(campaign,position,url) VALUES({:id},{:position},{:url})",
              { id: b.id, position, url },
            ),
          );
        }
      } else if (op === "click") {
        const args = { id: b.id, position: b.position };
        if (
          !run(
            "UPDATE nl_link SET clicks=clicks+1 WHERE campaign={:id} AND position={:position}",
            args,
          )
        )
          throw new NotFoundError();
        result = rows(
          "SELECT url FROM nl_link WHERE campaign={:id} AND position={:position}",
          { url: "" },
          args,
        )[0];
      } else if (op === "unsubscribe") {
        const args = { token: b.token };
        if (
          run(
            "DELETE FROM newsletter WHERE id=(SELECT member FROM nl_optout WHERE token={:token})",
            args,
          )
        )
          run("UPDATE nl_campaign SET optouts=optouts+1 WHERE id={:id}", {
            id: b.id,
          });
        run("DELETE FROM nl_optout WHERE token={:token}", args);
      } else if (op === "claim") {
        // A crashed sender may have handed off the mail. Never replay it.
        run(
          "UPDATE nl_delivery SET state='unknown',member='' WHERE campaign={:id} AND state='sending' AND claimed<{:cutoff}",
          { id: b.id, cutoff: new Date(Date.now() - 600000).toISOString() },
        );
        const job = rows(
          `SELECT d.id,d.member,d.campaign,c.subject,c.html,c.plain FROM nl_delivery d
          JOIN nl_campaign c ON c.id=d.campaign WHERE d.campaign={:id}
          AND d.state='waiting' AND c.state='running' ORDER BY d.id LIMIT 1`,
          { id: 0, member: "", campaign: "", subject: "", html: "", plain: "" },
          { id: b.id },
        )[0];
        if (!job) {
          run(
            `UPDATE nl_campaign SET state='done',finished={:now} WHERE id={:id} AND state='running'
            AND NOT EXISTS (SELECT 1 FROM nl_delivery WHERE campaign={:id} AND state IN ('waiting','sending'))`,
            { id: b.id, now },
          );
          result = { empty: true };
          return;
        }
        const person = rows(
          "SELECT mail FROM newsletter WHERE id={:id} AND " + active,
          { mail: "" },
          { id: job.member },
        )[0];
        if (!person) {
          run(
            "UPDATE nl_delivery SET state='skipped',member='' WHERE id={:id}",
            { id: job.id },
          );
          result = { skipped: true };
          return;
        }
        run(
          "INSERT OR IGNORE INTO nl_optout(member,token) VALUES({:id},lower(hex(randomblob(32))))",
          { id: job.member },
        );
        const token = rows(
          "SELECT token FROM nl_optout WHERE member={:id}",
          { token: "" },
          { id: job.member },
        )[0].token;
        run(
          "UPDATE nl_delivery SET state='sending',claimed={:now} WHERE id={:id}",
          { now, id: job.id },
        );
        result = {
          id: job.id,
          to: person.mail,
          token,
          campaign: job.campaign,
          subject: job.subject,
          html: job.html,
          plain: job.plain,
        };
      } else if (op === "finish") {
        if (!["accepted", "failed", "unknown"].includes(b.state)) conflict();
        if (
          !run(
            "UPDATE nl_delivery SET state={:state},code={:code},member='' WHERE id={:id} AND state='sending'",
            { id: b.id, state: b.state, code: b.code },
          )
        )
          conflict();
      } else throw new NotFoundError();
    });
    return e.json(200, result);
  },
  $apis.requireSuperuserAuth(),
);
