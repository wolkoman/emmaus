// Disposable local PB with no recipients, mail transport or Kubernetes.
import assert from "node:assert/strict";
import PocketBase from "pocketbase";

async function test() {
  const p = new PocketBase("http://127.0.0.1:18099");
  p.autoCancellation(false);
  const monthlies = p.collection("monthlies");
  const renders = p.collection("renders");
  const call = (op: string, body: object) =>
    p.send("/api/emmaus-monthly/" + op, { method: "POST", body });
  await assert.rejects(call("approve", {}));
  await p
    .collection("_superusers")
    .authWithPassword("admin@emmaus.local", "localonly123");
  assert.equal((await monthlies.getList(1, 1)).totalItems, 0);
  const { id } = await monthlies.create({
    name: "Test",
    draftVersion: "a",
    data: { title: "A" },
  });
  const read = () => monthlies.getOne(id);
  const req = { id, version: "a", hash: "example" };
  await call("request", req);
  await assert.rejects(call("request", req));
  await assert.rejects(call("approve", { ...req, hash: "wrong" }));
  await call("cancel", req);
  await assert.rejects(call("approve", req));
  await call("request", req);
  await monthlies.update(id, { requestedAt: "2020-01-01 00:00:00.000Z" });
  await assert.rejects(call("approve", req));
  await call("request", req);
  await monthlies.update(id, { draftVersion: "b" });
  await assert.rejects(call("approve", req));
  assert.equal((await read()).publishedAt, "");
  const confirm = { ...req, version: "b" };
  await call("approve", confirm);
  await assert.rejects(call("approve", confirm));
  const approved = await read();
  assert(approved.approvedAt && !approved.reviewHash && !approved.publishedAt);
  const job = async () =>
    (
      await renders.create({
        url: "https://example.invalid",
        status: "running",
        paper: { widthMm: 10, heightMm: 10 },
      })
    ).id;
  const done = (jobId: string) =>
    renders.update(jobId, {
      status: "done",
      pdf: new File(["%PDF-1.4\n%%EOF"], "test.pdf", {
        type: "application/pdf",
      }),
    });
  const batch = {
    id,
    version: approved.draftVersion,
    base: "https://example.invalid",
    ids: await Promise.all([job(), job(), job()]),
  };
  await call("register", batch);
  await done(batch.ids[0]);
  await done(batch.ids[1]);
  assert.equal((await read()).publishedAt, "");
  await done(batch.ids[2]);
  const published = await read();
  assert(published.publishedAt && published.insertPdfUrl);
  assert.deepEqual(published.publishedData, { title: "A" });
  await monthlies.update(id, {
    data: { title: "B" },
    draftVersion: "c",
    publicationJobs: "",
  });
  await assert.rejects(call("register", batch));
  assert.deepEqual((await read()).publishedData, { title: "A" });
  const next = {
    ...batch,
    version: "c",
    ids: await Promise.all([job(), job()]),
  };
  await done(next.ids[0]);
  await done(next.ids[1]);
  await call("register", next);
  assert.deepEqual((await read()).publishedData, { title: "B" });
  assert.equal((await read()).insertPdfUrl, "");
  assert.equal((await read()).publishedVersion, "c");
  await monthlies.update(id, { draftVersion: "d", data: { title: "C" } });
  const failed = {
    ...batch,
    version: "d",
    ids: await Promise.all([job(), job()]),
  };
  await call("register", failed);
  await done(failed.ids[0]);
  await renders.update(failed.ids[1], { status: "error", error: "Test" });
  const retained = await read();
  assert(retained.approvedAt && !retained.publicationJobs);
  assert.deepEqual(retained.publishedData, { title: "B" });
  assert.equal(retained.publishedVersion, "c");
  console.log("Monthly approvals OK. SMTP calls: 0");
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
