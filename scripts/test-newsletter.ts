// Run only against an empty, disposable local PB (see docs/newsletter.md).
// All calls stay on loopback. No SMTP client is imported.
import assert from "node:assert/strict";
import PocketBase from "pocketbase";
import { render } from "@react-email/components";
import {
  archivedContent,
  extractContent,
  renderContent,
  starter,
  ContentError,
} from "../app/(domain)/newsletter/content";
import NewYear from "../emails/one-time/new-year-newsletter";
import Monthly from "../emails/monthly-newsletter";
import Christmas from "../emails/one-time/christmas-newsletter";
import {
  deliver,
  freeze,
  validAddress,
  allowedDestination,
  type Message,
} from "../app/(domain)/newsletter/delivery";
import type { Job, Stats } from "../app/(domain)/newsletter/queue";

async function test() {
  const c = new PocketBase("http://127.0.0.1:18097");
  c.autoCancellation(false);
  const call = (op: string, body = {}) =>
    c.send("/api/emmaus-newsletter/" + op, { method: "POST", body });
  await assert.rejects(call("list"));
  await c
    .collection("_superusers")
    .authWithPassword("admin@emmaus.local", "localonly123");
  const members = c.collection("newsletter");
  assert.equal(
    (await members.getList(1, 1)).totalItems,
    0,
    "Use a fresh disposable instance",
  );
  assert.equal((await call("list")).campaigns.length, 0);
  const now = new Date("2026-01-01T00:00:00Z");
  for (const bad of ["a@b.c,b@b.c", "a@b.c\r\nBcc: other@demo.test"])
    assert(!validAddress(bad));
  assert(!allowedDestination("https://emmaus.wien.example.com/"));
  assert(!allowedDestination("https://emmaus.wien/termine?email=someone"));
  const [one, two, three] = await Promise.all(
    [true, true, true, false].map((active, i) =>
      members.create({
        mail: "fake" + i + "@example.invalid",
        active,
      }),
    ),
  );
  const data: Stats = await call("list");
  assert.equal(data.active, 3);
  const id = "a".repeat(32);
  const html = await render(Christmas({ preview: "Vorschau" }));
  for (const template of [
    html,
    await render(NewYear({})),
    await render(Monthly(Monthly.PreviewProps)),
  ]) {
    const source = extractContent(template);
    const rebuilt = await renderContent(source, "Vorschau");
    assert.equal(extractContent(rebuilt), source);
    assert(rebuilt.includes("newsletter/abmelden"));
  }
  for (const invalid of [
    "<script>x</script>",
    '<p style="color:red">Text</p>',
    '<a href="javascript:alert(1)">Link</a>',
    '<img src="https://invalid.example/pixel">',
    "<table><tr><td>Datum</td></tr></table>",
  ])
    await assert.rejects(
      renderContent(starter("Test") + invalid, "Test"),
      ContentError,
    );
  const snapshot = freeze(
    await renderContent(extractContent(html), "Vorschau"),
    id,
  );
  assert(snapshot.urls.includes("https://www.emmaus.wien/termine"));
  assert(snapshot.plain.includes("/newsletter/klick/"));
  assert(!snapshot.urls.some((u) => u.includes("abmelden")));
  const draft = {
    source: "christmas-2026",
    content: extractContent(html),
    id,
    subject: "Test",
    preview: "Vorschau",
    title: "Test",
    revision: 0,
  };
  await call("save", draft);
  await assert.rejects(call("save", draft));
  assert.equal((await call("details", { id })).html, draft.content);
  const plan = {
    ...draft,
    revision: 1,
    monthlyId: "",
    updated: "",
    count: 3,
    ...snapshot,
  };
  await assert.rejects(call("start", { ...plan, count: 2 }));
  const send = plan;
  const attempts = await Promise.allSettled([
    call("start", send),
    call("start", send),
  ]);
  assert.equal(attempts.filter((x) => x.status === "fulfilled").length, 1);
  await assert.rejects(call("save", { ...draft, revision: 2 }));
  await members.update(two.id, { active: false });
  const claimed = await Promise.all([
    call("claim", { id }),
    call("claim", { id }),
    call("claim", { id }),
  ]);
  const jobs = claimed.filter((j) => j.to) as Job[];
  assert.equal(jobs.length, 2);
  assert.deepEqual(
    new Set(jobs.map((j) => j.to)),
    new Set([one.mail, three.mail]),
  );
  const job = jobs.find((j) => j.to === one.mail)!;
  const other = jobs.find((j) => j.to === three.mail)!;
  await call("finish", {
    id: other.id,
    state: "accepted",
    code: 0,
  });
  assert.equal(job.to, one.mail);
  assert.equal(job.token.length, 64);
  await assert.rejects(call("start", send));
  const fake: Message[] = [];
  const outcome = await deliver(job, async (m) => {
    fake.push(m);
    return { accepted: [m.to] };
  });
  assert.equal(outcome.state, "accepted");
  assert(fake[0].html.includes("abmelden#" + id + "." + job.token));
  assert(fake[0].text.includes("abmelden#" + id + "." + job.token));
  assert(
    !fake[0].html
      .match(/klick[^"]+/g)
      ?.some((link) => link.includes(job.token)),
  );
  await call("finish", { id: job.id, ...outcome });
  assert((await call("claim", { id })).empty);
  await Promise.all(
    Array.from({ length: 5 }, () => call("click", { id, position: 0 })),
  );
  const detail = await call("details", { id });
  assert.equal(detail.links[0].clicks, 5);
  assert.equal(archivedContent(id, detail), draft.content);
  assert(!archivedContent(id, detail).includes("/newsletter/"));
  assert.equal((await call("list")).campaigns[0].state, "done");
  await call("unsubscribe", { id, token: job.token });
  await call("unsubscribe", { id, token: job.token });
  assert.equal((await call("list")).campaigns[0].optouts, 1);
  assert.equal((await call("list")).active, 1);
  const issue = await c
    .collection("monthlies")
    .create({ name: "Test", month: "2026-01", publishedAt: now.toISOString() });
  const monthly = {
    ...send,
    source: "monthly-" + issue.id,
    id: "b".repeat(32),
    revision: 0,
    count: 1,
    monthlyId: issue.id,
    updated: issue.updated,
  };
  await call("start", monthly);
  assert((await call("claim", { id })).empty);
  const m = await call("claim", { id: monthly.id });
  assert.equal(m.to, three.mail);
  assert((await c.collection("monthlies").getOne(issue.id)).newsletterSentAt);
  assert.equal(
    (
      await deliver(m, async () => {
        throw new Error("timeout");
      })
    ).state,
    "unknown",
  );
  const fail = await deliver(m, async () => {
    throw { responseCode: 450 };
  });
  await call("finish", { ...fail, id: m.id });
  assert((await call("claim", { id: monthly.id })).empty);
  assert(
    (await call("list")).totals.some(
      (t: { state: string }) => t.state === "failed",
    ),
  );
  const custom = {
    ...draft,
    id: "f".repeat(32),
    source: "custom-" + "f".repeat(32),
    content: starter("Frühling & Sommer"),
  };
  await call("save", custom);
  const edited = { ...custom, revision: 1, content: starter("Herbst") };
  await call("save", edited);
  await assert.rejects(call("save", edited));
  assert.equal((await call("details", { id: custom.id })).html, edited.content);
  console.log("Newsletter integration OK. SMTP calls: 0");
}
test().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
