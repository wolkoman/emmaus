// Called both when jobs are registered and when each render finishes. The last
// successful job publishes the entire set even if the editor has closed.
module.exports = (tx, issue) => {
  const raw = issue.getString("publicationJobs");
  if (!raw || !issue.getString("approvedAt")) return;
  const jobs = JSON.parse(raw);
  const urls = [];
  for (const id of jobs.ids) {
    const job = tx.findRecordById("renders", id);
    if (job.getString("status") === "error") {
      issue.set("publicationJobs", "");
      tx.save(issue);
      return;
    }
    if (job.getString("status") !== "done" || !job.getString("pdf")) return;
    urls.push(
      jobs.base +
        "/api/files/renders/" +
        job.id +
        "/" +
        encodeURIComponent(job.getString("pdf")),
    );
  }
  issue.set("flyerPdfUrl", urls[0]);
  issue.set("posterPdfUrl", urls[1]);
  issue.set("insertPdfUrl", urls[2] || "");
  issue.set("publishedVersion", issue.getString("draftVersion"));
  issue.set("publishedAt", new Date().toISOString());
  issue.set("publicationJobs", "");
  // Copy the opaque JSON in SQLite, without converting JSON numbers or arrays in JS.
  tx.save(issue);
  tx.db()
    .newQuery("UPDATE monthlies SET publishedData=data WHERE id={:id}")
    .bind({ id: issue.id })
    .execute();
};
