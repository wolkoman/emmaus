import { pb } from "@/util/pocketbase";
export type State = "draft" | "running" | "done";
export type Result = "accepted" | "failed" | "unknown";
export type Fields = {
  subject: string;
  preview: string;
  content?: string;
  title?: string;
};
export type Campaign = Pick<Fields, "subject" | "preview"> & {
  id: string;
  source: string;
  title: string;
  revision: number;
  finished: string;
  state: State;
  optouts: number;
};
export type Total = {
  campaign: string;
  state: Result | "skipped" | "waiting" | "sending";
  total: number;
};
export type Stats = {
  campaigns: Campaign[];
  totals: Total[];
  active: number;
};
export type Detail = { html: string; links: { url: string; clicks: number }[] };
export type Job = {
  id: number;
  campaign: string;
  to: string;
  token: string;
  subject: string;
  html: string;
  plain: string;
};
type Commands = {
  list: [{}, Stats];
  details: [{ id: string }, Detail];
  save: [Fields & Pick<Campaign, "id" | "source" | "revision" | "title">, void];
  start: [
    Commands["save"][0] & {
      monthlyId: string;
      updated: string;
      count: number;
      html: string;
      plain: string;
      urls: string[];
    },
    void,
  ];
  click: [{ id: string; position: number }, { url: string }];
  unsubscribe: [{ id: string; token: string }, void];
  claim: [{ id: string }, Job | { empty: true } | { skipped: true }];
  finish: [Pick<Job, "id"> & { state: Result; code: number }, void];
};
export async function queue<K extends keyof Commands>(
  op: K,
  body: Commands[K][0],
): Promise<Commands[K][1]> {
  async function request() {
    const client = await pb();
    return client.send<Commands[K][1]>("/api/emmaus-newsletter/" + op, {
      method: "POST",
      body,
      requestKey: null,
    });
  }
  try {
    return await request();
  } catch (error) {
    // pb() clears an expired session on 401. Only retry a request explicitly
    // rejected by auth, never an ambiguous failure of a write.
    if ((error as { status?: number }).status !== 401) throw error;
    return request();
  }
}
export function enabled() {
  return (
    process.env.NEWSLETTER_SEND_ENABLED === "true" &&
    (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production")
  );
}
