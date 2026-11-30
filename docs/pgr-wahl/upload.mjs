// Uploads the PGR-Wahl PDFs to content_assets; re-running replaces the file on the same record.
import { readFile } from "node:fs/promises";
import path from "node:path";

const base = process.env.POCKETBASE_URL;
const files = process.argv.slice(2);
const auth = await fetch(
  `${base}/api/collections/_superusers/auth-with-password`,
  {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      identity: process.env.PB_ADMIN_EMAIL,
      password: process.env.PB_ADMIN_PASSWORD,
    }),
  },
);
if (!auth.ok) throw new Error(`auth failed: ${auth.status}`);
const { token } = await auth.json();
const headers = { authorization: token };
console.log("host", new URL(base).host);

for (const file of files) {
  const name = path.basename(file);
  const key = `manual/pgr-wahl-2027/${name}`;
  const found = await fetch(
    `${base}/api/collections/content_assets/records?filter=${encodeURIComponent(`cockpit_path="${key}"`)}`,
    { headers },
  ).then((r) => r.json());
  const existing = found.items?.[0];
  const form = new FormData();
  form.set("cockpit_path", key);
  form.set(
    "file",
    new Blob([await readFile(file)], { type: "application/pdf" }),
    name,
  );
  const res = await fetch(
    `${base}/api/collections/content_assets/records${existing ? `/${existing.id}` : ""}`,
    { method: existing ? "PATCH" : "POST", headers, body: form },
  );
  if (!res.ok) throw new Error(`${name}: ${res.status} ${await res.text()}`);
  const rec = await res.json();
  console.log(
    existing ? "updated" : "created",
    `${base}/api/files/content_assets/${rec.id}/${rec.file}`,
  );
}
