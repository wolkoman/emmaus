import { syncInstagram } from "@/domain/instagram/sync";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

// Triggered hourly by the emmaus-instagram-sync CronJob (deploy/helm).
export async function GET(request: Request) {
  if (
    request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  const result = await syncInstagram();
  if (result.configured && result.added + result.updated + result.removed > 0) {
    revalidateTag("instagram", "hours");
  }
  return NextResponse.json(result);
}
