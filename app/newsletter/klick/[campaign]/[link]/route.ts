import { queue } from "@/domain/newsletter/queue";
import { allowedDestination } from "@/domain/newsletter/delivery";

export async function HEAD() {
  return new Response(null, { status: 204 });
}
export async function GET(
  request: Request,
  { params }: { params: Promise<{ campaign: string; link: string }> },
) {
  const { campaign, link } = await params;
  if (!/^[a-f0-9]{32}$/.test(campaign) || !/^\d{1,4}$/.test(link))
    return new Response(null, { status: 404 });
  if (
    request.headers.get("purpose") === "prefetch" ||
    request.headers.get("sec-purpose")?.includes("prefetch")
  )
    return new Response(null, { status: 204 });
  try {
    const { url } = await queue("click", {
      id: campaign,
      position: Number(link),
    });
    if (!allowedDestination(url)) return new Response(null, { status: 404 });
    return new Response(null, {
      status: 302,
      headers: {
        Location: url,
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch (e) {
    return new Response(null, {
      status: (e as { status?: number }).status === 404 ? 404 : 503,
    });
  }
}
