"use server";
import { queue } from "@/domain/newsletter/queue";

export async function unsubscribe(key: string) {
  if (!/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(key)) return false;
  const [id, token] = key.split(".");
  await queue("unsubscribe", { id, token });
  return true;
}
