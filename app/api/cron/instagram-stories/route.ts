import { snapshotStoryInsights } from "@/domain/instagram/insights";
import { NextResponse } from "next/server";

// Triggered hourly by the emmaus-instagram-stories CronJob (deploy/helm).
export async function GET(request: Request) {
  if (
    request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  return NextResponse.json(await snapshotStoryInsights());
}
