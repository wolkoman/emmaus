"use server";

import {
  reviewRecord,
  hasInsert,
  approve,
  publish,
  printJob,
} from "@/domain/monthly/approval";
import { fetchMonthlyByName } from "@/domain/monthly/monthly-repo";

export async function previewIssue(key: string) {
  const r = await reviewRecord(key);
  if (!r) return null;
  return {
    name: r.name,
    version: r.draftVersion,
    layouts: [
      { title: "Flyer", ...printJob(r, "flyer"), pages: 2 },
      { title: "Plakat", ...printJob(r, "poster"), pages: 1 },
      ...(hasInsert(r)
        ? [{ title: "Einlage", ...printJob(r, "insert"), pages: 2 }]
        : []),
    ],
  };
}

export async function approveIssue(key: string, version: string) {
  const r = await reviewRecord(key);
  if (!r) return "invalid";
  if (!version || r.draftVersion !== version) return "changed";
  await approve(r);
  try {
    const approved = await fetchMonthlyByName(r.name);
    if (!approved) throw Error();
    await publish(approved);
    return "approved";
  } catch {
    return "retry";
  }
}
